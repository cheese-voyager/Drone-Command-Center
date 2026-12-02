import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BufferGeometry } from "three";
import {
  BOX_BOTTOM,
  DIM,
  ROTOR_POCKETS,
  buildArmGeometry,
  buildGearArchGeometry,
  buildLowerPlateGeometry,
  buildMagazineFloorGeometry,
  buildMountFlangeGeometry,
  buildRotorGeometry,
  buildTopPlateGeometry,
  chuteCurve,
  seedSlots,
  visibleSeedCount,
} from "../src/components/drone3d/geometry";
import { DroneViewer } from "../src/components/drone3d/DroneViewer";
import { SEED_SLOT_COUNT } from "../src/components/drone3d/constants";

function assertValid(geometry: BufferGeometry) {
  const positions = geometry.getAttribute("position");
  expect(positions.count).toBeGreaterThan(0);
  expect(Array.from(positions.array as Float32Array).every(Number.isFinite)).toBe(true);
}

describe("model drone 3D", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["lengan", buildArmGeometry],
    ["pelat atas", buildTopPlateGeometry],
    ["pelat bawah", buildLowerPlateGeometry],
    ["lengkung landing gear", buildGearArchGeometry],
    ["lantai magazine", buildMagazineFloorGeometry],
    ["flens magazine", buildMountFlangeGeometry],
    ["rotor", buildRotorGeometry],
  ])("geometri %s valid", (_, build) => assertValid(build()));

  it("lengan menjangkau wheelbase F450 dan landing gear menyentuh kaki skid", () => {
    const arm = buildArmGeometry();
    arm.computeBoundingBox();
    expect(arm.boundingBox!.max.x).toBeCloseTo(DIM.armReach + 19, 0);
    const gear = buildGearArchGeometry();
    gear.computeBoundingBox();
    // Kaki berakhir di sumbu skid (batang skid menembus kaki).
    expect(gear.boundingBox!.min.y).toBeLessThanOrEqual(DIM.gearFootY + 1);
    expect(gear.boundingBox!.min.y).toBeGreaterThan(DIM.gearFootY - DIM.gearThickness);
  });

  it("pipa berawal di lantai magazine dan berakhir di dalam rotary chamber", () => {
    for (const side of [-1, 1] as const) {
      const curve = chuteCurve(side);
      expect(curve.getPoint(0).y).toBeGreaterThan(BOX_BOTTOM);
      const end = curve.getPoint(1);
      expect(Math.hypot(end.x, end.y - DIM.drumY)).toBeLessThan(DIM.drumRadius);
    }
  });

  it("bola rotor muat di dalam chamber", () => {
    for (const [x, y] of ROTOR_POCKETS) {
      expect(Math.hypot(x, y) + DIM.ballRadius).toBeLessThan(DIM.drumRadius - 2);
    }
  });

  it("jumlah seed mengikuti rasio isi dan kosong saat data tidak ada", () => {
    const capacity = seedSlots().length;
    expect(capacity).toBe(SEED_SLOT_COUNT);
    expect(visibleSeedCount(null, capacity)).toBe(0);
    expect(visibleSeedCount(undefined, capacity)).toBe(0);
    expect(visibleSeedCount(Number.NaN, capacity)).toBe(0);
    expect(visibleSeedCount(0.5, capacity)).toBe(8);
    expect(visibleSeedCount(2, capacity)).toBe(capacity);
    expect(visibleSeedCount(-1, capacity)).toBe(0);
  });

  it("menampilkan fallback teks bila WebGL tidak tersedia", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(<DroneViewer mode="front" />);
    expect(screen.getByRole("img", { name: /tampak depan/ })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("WebGL tidak aktif");
  });
});
