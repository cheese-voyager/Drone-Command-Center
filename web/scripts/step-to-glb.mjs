/*
 * Konversi "drone Astraversa.STEP" (SolidWorks, mm, Y atas, depan = +X) ke
 * public/models/astra-versa.glb dalam koordinat dashboard (mm, Y atas, depan = +Z, lengan merah = +X).
 *
 * Alat konversi tidak dipasang di package.json (dipakai sekali, bukan saat build). Jalankan di folder sementara:
 *   npm i occt-import-js@0.0.23 @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer@1
 *   node step-to-glb.mjs "<path>/drone Astraversa.STEP" "<web>/public/models/astra-versa.glb"
 * Setelah konversi ulang, perbarui angka DIM di src/components/drone3d/geometry.ts dari laporan yang dicetak.
 */
import fs from "node:fs";
import occtFactory from "occt-import-js";
import { Document, NodeIO } from "@gltf-transform/core";
import { weld, quantize, meshopt, prune } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

const [src, out] = process.argv.slice(2);
const occt = await occtFactory();
const res = occt.ReadStepFile(new Uint8Array(fs.readFileSync(src)), { linearUnit: "millimeter", linearDeflectionType: "bounding_box_ratio", linearDeflection: 0.0012, angularDeflection: 0.3 });
if (!res.success) throw new Error("STEP gagal dibaca");

// Nama produk per mesh dari pohon assembly (mesh stepper tidak bernama).
const owner = [];
(function walk(n, name) { (n.meshes ?? []).forEach((i) => (owner[i] = n.name || name)); (n.children ?? []).forEach((c) => walk(c, c.name || name)); })(res.root, "");

const ROLE = [
  [/^bottom plate/, "frame", "plate"],
  [/^Frame_Chasis_Superior/, "frame", "plate"],
  [/^Brazo/, "arms", null],
  [/^crab lag/, "landingGear", "gear"],
  [/^carbon pipe/, "landingGear", "carbon"],
  [/^Leg rubber/, "landingGear", "cap"],
  [/^karet/, "landingGear", "cap"], // klem karet: oranye di render CAD
  [/^magazine/, "seedMagazine", "housing"],
  [/^mounting new seeder/, "seedMagazine", "mount"],
  [/^chamber small/, "rotaryChamber", "rotor"],
  [/^motorstepper/, "rotaryChamber", "carbon"],
];
const BASE = { plate: [0.93, 0.94, 0.92], armRed: [0.75, 0.13, 0.25], armBlue: [0.42, 0.44, 0.85], gear: [0.12, 0.14, 0.13], carbon: [0.23, 0.25, 0.24], cap: [0.93, 0.78, 0.61], housing: [0.8, 0.82, 0.8], mount: [0.55, 0.58, 0.56], rotor: [0.89, 0.76, 0.61], shaft: [0.66, 0.68, 0.66] };

// Pusat = pusat pelat atas di bidang XZ; y = 0 di permukaan atas lengan.
const bbox = (m) => { const p = m.attributes.position.array; const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[i + k]); mx[k] = Math.max(mx[k], p[i + k]); } return { mn, mx }; };
const chassis = res.meshes.find((m, i) => /^Frame_Chasis/.test(owner[i]));
const arm = res.meshes.find((m, i) => /^Brazo/.test(owner[i]));
const cb = bbox(chassis);
const cx = (cb.mn[0] + cb.mx[0]) / 2, cz = (cb.mn[2] + cb.mx[2]) / 2, y0 = bbox(arm).mx[1];
const tf = (x, y, z) => [-(z - cz), y - y0, x - cx];

// ARM_LAYOUT dashboard: 0 depan-kanan, 1 belakang-kanan, 2 belakang-kiri, 3 depan-kiri.
const armIndex = (x, z) => (x > 0 ? (z > 0 ? 0 : 1) : z < 0 ? 2 : 3);

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene("astra-versa");
const mats = {};
const mat = (key) => (mats[key] ??= doc.createMaterial(key).setBaseColorFactor([...BASE[key], 1]).setRoughnessFactor(0.55).setMetallicFactor(0));
const report = { center: { cx, cz, y0 }, parts: [], arms: [] };
let minY = Infinity;

res.meshes.forEach((m, i) => {
  const name = owner[i];
  const role = ROLE.find(([re]) => re.test(name));
  if (!role) throw new Error(`Part tanpa peran: ${name}`);
  const p = m.attributes.position.array, n = m.attributes.normal.array;
  const pos = new Float32Array(p.length), nor = new Float32Array(n.length);
  let sx = 0, sz = 0;
  for (let v = 0; v < p.length; v += 3) {
    const [x, y, z] = tf(p[v], p[v + 1], p[v + 2]);
    pos.set([x, y, z], v); sx += x; sz += z; minY = Math.min(minY, y);
    nor.set([-n[v + 2], n[v + 1], n[v]], v);
  }
  const count = p.length / 3;
  const extras = { part: role[1], source: name };
  let key = role[2];
  if (role[1] === "arms") {
    const ax = sx / count, az = sz / count;
    extras.arm = armIndex(ax, az);
    key = ax > 0 ? "armRed" : "armBlue"; // warna per sisi mengikuti render CAD tampak depan
    // Pusat dudukan motor: titik-titik terjauh dari sumbu.
    let maxR = 0; for (let v = 0; v < pos.length; v += 3) maxR = Math.max(maxR, Math.hypot(pos[v], pos[v + 2]));
    let tx = 0, tz = 0, k = 0; for (let v = 0; v < pos.length; v += 3) if (Math.hypot(pos[v], pos[v + 2]) > maxR - 30) { tx += pos[v]; tz += pos[v + 2]; k++; }
    report.arms[extras.arm] = { x: +(tx / k).toFixed(1), z: +(tz / k).toFixed(1), reach: +Math.hypot(tx / k, tz / k).toFixed(1) };
  }
  // Poros stepper (menonjol ke arah chamber) memakai material logam terang.
  if (/^motorstepper/.test(name) && bbox(m).mn[0] > 647) key = "shaft";
  extras.material = key;
  const prim = doc.createPrimitive()
    .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(pos).setBuffer(buffer))
    .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(nor).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(m.index.array)).setBuffer(buffer))
    .setMaterial(mat(key));
  const label = `${role[1]}-${i}`;
  scene.addChild(doc.createNode(label).setMesh(doc.createMesh(label).addPrimitive(prim)).setExtras(extras));
  report.parts.push({ label, source: name, part: role[1], material: key, tris: m.index.array.length / 3 });
});
report.groundOffset = -minY;

await MeshoptEncoder.ready;
await doc.transform(weld(), prune(), quantize({ quantizePosition: 14, quantizeNormal: 10 }), meshopt({ encoder: MeshoptEncoder, level: "high" }));
const io = new NodeIO().registerExtensions((await import("@gltf-transform/extensions")).ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
fs.writeFileSync(out, await io.writeBinary(doc));
report.bytes = fs.statSync(out).size;
report.tris = report.parts.reduce((s, p) => s + p.tris, 0);
console.log(JSON.stringify(report, null, 1));
