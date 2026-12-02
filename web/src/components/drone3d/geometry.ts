import { BoxGeometry, BufferGeometry, CubicBezierCurve3, ExtrudeGeometry, Path, Shape, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/*
 * Dimensi dalam milimeter. Origin: pusat drone, y = 0 di permukaan atas lengan,
 * +z = depan (sisi muka rotary chamber), +y = atas.
 *
 * shortcut: semua nilai diestimasi dari 5 render CAD di "Foto Drone.zip" (tanpa
 * file STEP), diskalakan dari tampak depan dengan asumsi wheelbase F450 = 450 mm.
 * Ganti dengan GLB hasil ekspor CAD bila file aslinya tersedia.
 * Rincian bagian yang diestimasi: docs/drone-3d-model.md.
 */
export const DIM = {
  armReach: 225, // F450: wheelbase 450 mm (spesifikasi umum F450)
  armRoot: 40,
  armWidth: 27,
  armHeight: 14,
  plateThickness: 2,
  lowerPlateY: -44,
  gearTopY: -46,
  gearFootX: 105,
  gearFootY: -181,
  gearArchZ: 50,
  gearThickness: 8,
  gearDepth: 12,
  skidLength: 210,
  skidRadius: 4,
  capRadius: 5.5,
  capLength: 16,
  rodX: 21,
  rodY: -58,
  rodLength: 200,
  rodRadius: 3,
  flangeY: -62,
  flangeW: 150,
  flangeD: 76,
  boxTop: -65,
  boxHeight: 28,
  boxW: 113,
  boxD: 70,
  wall: 1.6,
  chuteX: 40,
  chuteRadius: 13,
  drumY: -141,
  drumRadius: 33.5,
  drumDepth: 34,
  shaftRadius: 5,
  ballRadius: 11,
} as const;

export const GROUND_OFFSET = -DIM.gearFootY + DIM.skidRadius;

/*
 * Empat lengan konfigurasi X. Dari tampak depan CAD, sepasang lengan di kanan penonton
 * berwarna merah (+x) dan sepasang di kiri biru (-x). Indeks dipakai untuk sorotan per lengan.
 */
export const ARM_LAYOUT = [
  { angle: -Math.PI / 4, color: "armRed" },
  { angle: Math.PI / 4, color: "armRed" },
  { angle: (3 * Math.PI) / 4, color: "armBlue" },
  { angle: (-3 * Math.PI) / 4, color: "armBlue" },
] as const;

/** Posisi dunia (satuan 100 mm) dudukan motor di ujung lengan ke-`index`. */
export function armTip(index: number): [number, number, number] {
  const { angle } = ARM_LAYOUT[index];
  const r = DIM.armReach / 100;
  return [Math.cos(angle) * r, GROUND_OFFSET / 100 + 0.04, -Math.sin(angle) * r];
}
export const BOX_BOTTOM = DIM.boxTop - DIM.boxHeight;

function extrude(shape: Shape, depth: number): ExtrudeGeometry {
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 18 });
}

function circlePath(x: number, y: number, r: number): Path {
  const p = new Path();
  p.absarc(x, y, r, 0, Math.PI * 2, true);
  return p;
}

/** Lubang lonjong (stadium) dengan sumbu panjang searah `angle`. */
function slotPath(x: number, y: number, length: number, width: number, angle: number): Path {
  const half = Math.max(0, length / 2 - width / 2);
  const r = width / 2;
  const dx = Math.cos(angle) * half;
  const dy = Math.sin(angle) * half;
  const p = new Path();
  p.absarc(x + dx, y + dy, r, angle - Math.PI / 2, angle + Math.PI / 2, false);
  p.absarc(x - dx, y - dy, r, angle + Math.PI / 2, angle + (Math.PI * 3) / 2, false);
  return p;
}

function trianglePath(a: [number, number], b: [number, number], c: [number, number]): Path {
  const p = new Path();
  // Searah jarum jam agar terbaca sebagai lubang.
  p.moveTo(...a);
  p.lineTo(...c);
  p.lineTo(...b);
  p.closePath();
  return p;
}

/** Lubang segitiga bergantian (truss Warren) di dalam persegi panjang x0..x1, y0..y1. */
function trussHoles(x0: number, x1: number, y0: number, y1: number, bays: number, web: number): Path[] {
  const holes: Path[] = [];
  const step = (x1 - x0) / bays;
  for (let i = 0; i < bays; i += 1) {
    const a = x0 + i * step;
    const b = a + step;
    const mid = (a + b) / 2;
    const inset = web * 0.9;
    if (i % 2 === 0) {
      holes.push(trianglePath([a + inset, y0 + web], [b - inset, y0 + web], [mid, y1 - web]));
    } else {
      holes.push(trianglePath([a + inset, y1 - web], [mid, y0 + web], [b - inset, y1 - web]));
    }
  }
  return holes;
}

function indexless(geometry: BufferGeometry): BufferGeometry {
  return geometry.index ? geometry.toNonIndexed() : geometry;
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts.map(indexless), false);
  if (!merged) throw new Error("Gagal menggabungkan geometri drone");
  parts.forEach((part) => part.dispose());
  return merged;
}

/**
 * Satu lengan F450 dalam koordinat lokal: sumbu +x dari pusat ke ujung, y = 0 di
 * permukaan atas. Berisi permukaan atas bertruss, dua dinding samping bertruss,
 * blok pangkal dengan braket berlubang U, dudukan motor berlubang,
 * dan sirip ujung berlubang lonjong.
 */
export function buildArmGeometry(): BufferGeometry {
  const { armRoot, armReach, armWidth, armHeight } = DIM;
  const beamEnd = armReach - 16;
  const half = armWidth / 2;
  const skin = 2;
  const parts: BufferGeometry[] = [];

  // Permukaan atas (bidang XY lalu diputar ke XZ).
  const top = new Shape();
  top.moveTo(armRoot, -half);
  top.lineTo(beamEnd, -half);
  top.lineTo(beamEnd, half);
  top.lineTo(armRoot, half);
  top.closePath();
  top.holes.push(...trussHoles(armRoot + 34, beamEnd - 4, -half, half, 6, 3.2));
  const topGeo = extrude(top, skin);
  topGeo.rotateX(Math.PI / 2);
  parts.push(topGeo);

  // Dinding samping bertruss.
  for (const side of [-1, 1]) {
    const wall = new Shape();
    wall.moveTo(armRoot, -armHeight);
    wall.lineTo(beamEnd, -armHeight);
    wall.lineTo(beamEnd, 0);
    wall.lineTo(armRoot, 0);
    wall.closePath();
    wall.holes.push(...trussHoles(armRoot + 34, beamEnd - 4, -armHeight, 0, 8, 2.4));
    const wallGeo = extrude(wall, skin);
    wallGeo.translate(0, 0, side > 0 ? half - skin : -half);
    parts.push(wallGeo);
  }

  // Bagian bawah balok terbuka (lubang truss di render CAD tembus pandang).
  // Blok pangkal pejal.
  const root = new BoxGeometry(34, armHeight, armWidth);
  root.translate(armRoot + 17, -armHeight / 2, 0);
  parts.push(root);

  // Braket pangkal menggantung sampai pelat bawah, dengan bukaan U dari bawah.
  const drop = -DIM.lowerPlateY - DIM.plateThickness;
  const bracket = new Shape();
  bracket.moveTo(armRoot + 2, -armHeight);
  bracket.lineTo(armRoot + 2, -drop);
  bracket.lineTo(armRoot + 9, -drop);
  bracket.lineTo(armRoot + 9, -drop + 12);
  bracket.absarc(armRoot + 17, -drop + 12, 8, Math.PI, 0, true);
  bracket.lineTo(armRoot + 25, -drop);
  bracket.lineTo(armRoot + 32, -drop);
  bracket.lineTo(armRoot + 32, -armHeight);
  bracket.closePath();
  const bracketGeo = extrude(bracket, armWidth - 6);
  bracketGeo.translate(0, 0, -(armWidth - 6) / 2);
  parts.push(bracketGeo);

  // Dudukan motor di ujung: piringan dengan lubang tengah dan 4 lubang baut.
  const pad = new Shape();
  pad.absarc(armReach, 0, 19, 0, Math.PI * 2, false);
  pad.holes.push(circlePath(armReach, 0, 4));
  for (let i = 0; i < 4; i += 1) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    pad.holes.push(circlePath(armReach + Math.cos(a) * 9.5, Math.sin(a) * 9.5, 1.6));
  }
  const padGeo = extrude(pad, 3);
  padGeo.rotateX(Math.PI / 2);
  parts.push(padGeo);

  // Penghubung balok ke dudukan.
  const neck = new BoxGeometry(armReach - beamEnd, armHeight * 0.6, armWidth * 0.8);
  neck.translate((beamEnd + armReach) / 2 - 4, -armHeight * 0.3, 0);
  parts.push(neck);

  // Sirip ujung menggantung dengan lubang lonjong.
  const fin = new Shape();
  fin.moveTo(armReach - 16, -3);
  fin.lineTo(armReach + 12, -3);
  fin.lineTo(armReach + 6, -46);
  fin.lineTo(armReach - 10, -46);
  fin.closePath();
  fin.holes.push(slotPath(armReach - 1, -25, 22, 8, Math.PI / 2));
  const finGeo = extrude(fin, 3);
  finGeo.translate(0, 0, -1.5);
  parts.push(finGeo);

  return merge(parts);
}

/** Pelat tengah atas F450: empat lobus diagonal, lubang tengah, slot, lubang baut. */
export function buildTopPlateGeometry(): BufferGeometry {
  const shape = new Shape();
  const lobeR = 62;
  const lobeHalf = 18;
  const lobes = [45, 135, 225, 315].map((deg) => (deg * Math.PI) / 180);

  lobes.forEach((a, i) => {
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const px = -uy;
    const py = ux;
    const startX = ux * lobeR - px * lobeHalf;
    const startY = uy * lobeR - py * lobeHalf;
    const endX = ux * lobeR + px * lobeHalf;
    const endY = uy * lobeR + py * lobeHalf;
    if (i === 0) shape.moveTo(startX, startY);
    else shape.lineTo(startX, startY);
    shape.lineTo(endX, endY);
    const next = lobes[(i + 1) % lobes.length];
    const nx = Math.cos(next) * lobeR + Math.sin(next) * lobeHalf;
    const ny = Math.sin(next) * lobeR - Math.cos(next) * lobeHalf;
    const midA = (a + Math.PI / 4);
    shape.quadraticCurveTo(Math.cos(midA) * 34, Math.sin(midA) * 34, nx, ny);
  });

  shape.holes.push(circlePath(0, 0, 11));
  [0, 90, 180, 270].forEach((deg) => {
    const a = (deg * Math.PI) / 180;
    shape.holes.push(slotPath(Math.cos(a) * 25, Math.sin(a) * 25, 18, 6, a + Math.PI / 2));
  });
  lobes.forEach((a) => {
    shape.holes.push(slotPath(Math.cos(a) * 40, Math.sin(a) * 40, 14, 5, a));
    const px = -Math.sin(a);
    const py = Math.cos(a);
    for (const s of [-1, 1]) {
      shape.holes.push(circlePath(Math.cos(a) * 54 + px * 10 * s, Math.sin(a) * 54 + py * 10 * s, 1.6));
    }
  });

  const geo = extrude(shape, DIM.plateThickness);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** Pelat mounting bawah: persegi membulat dengan dua slot panjang dan lubang tengah. */
export function buildLowerPlateGeometry(): BufferGeometry {
  const w = 100;
  const d = 120;
  const r = 8;
  const shape = new Shape();
  shape.moveTo(-w / 2 + r, -d / 2);
  shape.lineTo(w / 2 - r, -d / 2);
  shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  shape.lineTo(w / 2, d / 2 - r);
  shape.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  shape.lineTo(-w / 2 + r, d / 2);
  shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  shape.lineTo(-w / 2, -d / 2 + r);
  shape.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  shape.holes.push(circlePath(0, 0, 9));
  for (const x of [-26, 26]) shape.holes.push(slotPath(x, 0, 62, 7, Math.PI / 2));
  const geo = extrude(shape, DIM.plateThickness);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, DIM.lowerPlateY - DIM.plateThickness, 0);
  return geo;
}

/** Garis tengah satu kaki landing gear (sisi +x): dari bawah pelat, miring keluar, lalu melengkung turun. */
export function gearCenterline(): [number, number][] {
  const points: [number, number][] = [];
  const p0: [number, number] = [36, DIM.gearTopY - 4];
  const p1: [number, number] = [82, -82];
  const foot: [number, number] = [DIM.gearFootX, DIM.gearFootY];
  for (let i = 0; i <= 6; i += 1) {
    const t = i / 6;
    points.push([p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t]);
  }
  // Lengkung kuadratik dari p1 ke kaki: kontrol searah garis miring agar sambungan halus.
  const c: [number, number] = [p1[0] + 16, p1[1] - 34];
  for (let i = 1; i <= 16; i += 1) {
    const t = i / 16;
    const u = 1 - t;
    points.push([u * u * p1[0] + 2 * u * t * c[0] + t * t * foot[0], u * u * p1[1] + 2 * u * t * c[1] + t * t * foot[1]]);
  }
  return points;
}

/** Satu lengkung landing gear utuh (kiri dan kanan + batang atas), diekstrusi sepanjang z. */
export function buildGearArchGeometry(): BufferGeometry {
  const right = gearCenterline();
  const center = [...right.map(([x, y]) => [-x, y] as [number, number]).reverse(), ...right];
  const halfT = DIM.gearThickness / 2;
  const outer: [number, number][] = [];
  const inner: [number, number][] = [];
  center.forEach((p, i) => {
    const prev = center[Math.max(0, i - 1)];
    const next = center[Math.min(center.length - 1, i + 1)];
    const tx = next[0] - prev[0];
    const ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    outer.push([p[0] + nx * halfT, p[1] + ny * halfT]);
    inner.push([p[0] - nx * halfT, p[1] - ny * halfT]);
  });
  const shape = new Shape();
  shape.moveTo(...outer[0]);
  outer.slice(1).forEach((p) => shape.lineTo(...p));
  inner.reverse().forEach((p) => shape.lineTo(...p));
  shape.closePath();

  // Ruas lurus antara kedua sisi (x -36..36) menjadi batang atas di bawah pelat bawah.
  // Slot memanjang di ruas miring (terlihat di tampak depan).
  for (const s of [-1, 1]) {
    const a = Math.atan2(-82 - (DIM.gearTopY - 4), 82 - 36) * (s > 0 ? 1 : -1);
    shape.holes.push(slotPath(59 * s, (DIM.gearTopY - 4 - 82) / 2, 30, 3, s > 0 ? a : Math.PI + a));
  }

  const archGeo = extrude(shape, DIM.gearDepth);
  archGeo.translate(0, 0, -DIM.gearDepth / 2);
  return archGeo;
}

/** Jalur pipa dari lubang lantai magazine menuju sisi atas rotary chamber. */
export function chuteCurve(side: 1 | -1): CubicBezierCurve3 {
  const { chuteX, drumY, drumRadius } = DIM;
  const endAngle = Math.PI / 4;
  const ex = Math.sin(endAngle) * (drumRadius - 8) * side;
  const ey = drumY + Math.cos(endAngle) * (drumRadius - 8);
  return new CubicBezierCurve3(
    new Vector3(chuteX * side, BOX_BOTTOM + 2, 0),
    new Vector3(chuteX * side, BOX_BOTTOM - 14, 0),
    new Vector3((chuteX - 2) * side, ey + 12, 0),
    new Vector3(ex, ey, 0),
  );
}

/** Lantai magazine dengan dua lubang masuk pipa. */
export function buildMagazineFloorGeometry(): BufferGeometry {
  const { boxW, boxD, wall, chuteX, chuteRadius } = DIM;
  const shape = new Shape();
  shape.moveTo(-boxW / 2, -boxD / 2);
  shape.lineTo(boxW / 2, -boxD / 2);
  shape.lineTo(boxW / 2, boxD / 2);
  shape.lineTo(-boxW / 2, boxD / 2);
  shape.closePath();
  for (const s of [-1, 1]) shape.holes.push(circlePath(chuteX * s, 0, chuteRadius - wall));
  const geo = extrude(shape, wall * 1.5);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, BOX_BOTTOM, 0);
  return geo;
}

/** Flens pemasangan magazine: bingkai di sekeliling bibir atas magazine. */
export function buildMountFlangeGeometry(): BufferGeometry {
  const { flangeW, flangeD, boxW, boxD } = DIM;
  const shape = new Shape();
  shape.moveTo(-flangeW / 2, -flangeD / 2);
  shape.lineTo(flangeW / 2, -flangeD / 2);
  shape.lineTo(flangeW / 2, flangeD / 2);
  shape.lineTo(-flangeW / 2, flangeD / 2);
  shape.closePath();
  const opening = new Path();
  opening.moveTo(-boxW / 2 + 2, -boxD / 2 + 2);
  opening.lineTo(-boxW / 2 + 2, boxD / 2 - 2);
  opening.lineTo(boxW / 2 - 2, boxD / 2 - 2);
  opening.lineTo(boxW / 2 - 2, -boxD / 2 + 2);
  opening.closePath();
  shape.holes.push(opening);
  for (const s of [-1, 1]) {
    shape.holes.push(slotPath((flangeW / 2 - 8) * s, 0, 30, 4, Math.PI / 2));
  }
  const geo = extrude(shape, 3);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, DIM.flangeY - 3, 0);
  return geo;
}

/** Cincin (annulus), opsional hanya sebagian sudut, diekstrusi sepanjang z. */
export function buildRingGeometry(outer: number, inner: number, depth: number, start = 0, end = Math.PI * 2): BufferGeometry {
  const shape = new Shape();
  const full = end - start >= Math.PI * 2 - 1e-6;
  if (full) {
    shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
    shape.holes.push(circlePath(0, 0, inner));
  } else {
    shape.absarc(0, 0, outer, start, end, false);
    shape.absarc(0, 0, inner, end, start, true);
    shape.closePath();
  }
  const geo = extrude(shape, depth);
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** Piringan dengan lubang poros. */
export function buildDiscGeometry(radius: number, holeRadius: number, depth: number): BufferGeometry {
  return buildRingGeometry(radius, holeRadius, depth);
}

/**
 * Rotor chamber: hub dan sekat lengkung berbentuk S yang membagi dua kantong,
 * mengikuti render seeder transparan.
 */
export function buildRotorGeometry(): BufferGeometry {
  const { drumRadius, drumDepth, shaftRadius } = DIM;
  const reach = drumRadius - 3.5;
  const thickness = 2.4;
  const tilt = -0.28;
  const center: [number, number][] = [];
  for (let i = 0; i <= 24; i += 1) {
    const s = -1 + (i / 24) * 2;
    const x = 9 * Math.sin(Math.PI * s);
    const y = reach * s;
    center.push([x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)]);
  }
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  center.forEach((p, i) => {
    const prev = center[Math.max(0, i - 1)];
    const next = center[Math.min(center.length - 1, i + 1)];
    const len = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
    const nx = -(next[1] - prev[1]) / len;
    const ny = (next[0] - prev[0]) / len;
    left.push([p[0] + nx * (thickness / 2), p[1] + ny * (thickness / 2)]);
    right.push([p[0] - nx * (thickness / 2), p[1] - ny * (thickness / 2)]);
  });
  const vane = new Shape();
  vane.moveTo(...left[0]);
  left.slice(1).forEach((p) => vane.lineTo(...p));
  right.reverse().forEach((p) => vane.lineTo(...p));
  vane.closePath();
  const depth = drumDepth - 5;
  const vaneGeo = extrude(vane, depth);
  vaneGeo.translate(0, 0, -depth / 2);
  const hub = buildRingGeometry(shaftRadius + 3, shaftRadius, depth);
  const back = buildDiscGeometry(drumRadius - 2.5, shaftRadius, 1.6);
  back.translate(0, 0, -depth / 2 - 0.8);
  return merge([vaneGeo, hub, back]);
}

/** Posisi kantong bola di rotor (relatif pusat chamber), dari render seeder transparan. */
export const ROTOR_POCKETS: [number, number][] = [160, -20].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return [Math.cos(a) * 19.5, Math.sin(a) * 19.5] as [number, number];
});

/**
 * Slot bola berurutan dari bawah ke atas: 2 kantong rotor, 2 per pipa, lalu 2 baris
 * x 5 di magazine (render seeder memperlihatkan 5 bola per baris yang bertumpuk).
 */
export function seedSlots(): Vector3[] {
  const { drumY, ballRadius, boxD, wall } = DIM;
  const slots: Vector3[] = ROTOR_POCKETS.map(([x, y]) => new Vector3(x, drumY + y, 0));
  for (const t of [0.78, 0.22]) {
    for (const side of [-1, 1] as const) slots.push(chuteCurve(side).getPoint(t));
  }
  const floorY = BOX_BOTTOM + wall * 1.5 + ballRadius;
  for (const z of [boxD / 4 - 2, -boxD / 4 + 2]) {
    for (const x of [-43, -21.5, 0, 21.5, 43]) slots.push(new Vector3(x, floorY, z));
  }
  return slots;
}

/** Jumlah bola yang ditampilkan untuk rasio isi 0..1. null = data tidak ada, tidak ada bola. */
export function visibleSeedCount(fill: number | null | undefined, capacity: number): number {
  if (fill === null || fill === undefined || !Number.isFinite(fill)) return 0;
  return Math.round(Math.min(1, Math.max(0, fill)) * capacity);
}
