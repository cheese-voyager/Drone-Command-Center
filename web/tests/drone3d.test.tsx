import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DIM, ROTOR_POCKETS, seedSlots, visibleSeedCount } from "../src/components/drone3d/geometry";
import { DroneViewer } from "../src/components/drone3d/DroneViewer";
import { SEED_SLOT_COUNT } from "../src/components/drone3d/constants";

const GLB_PATH = resolve(__dirname, "../public/models/astra-versa.glb");

/** Chunk JSON GLB (header 12 byte, lalu panjang chunk dan tipe 4 byte). Tanpa decoding mesh. */
function readGltfJson() {
  const buffer = readFileSync(GLB_PATH);
  expect(buffer.toString("ascii", 0, 4)).toBe("glTF");
  const length = buffer.readUInt32LE(12);
  return { size: buffer.length, json: JSON.parse(buffer.toString("utf8", 20, 20 + length)) };
}

describe("model drone 3D dari STEP", () => {
  afterEach(() => vi.restoreAllMocks());

  it("GLB memuat semua part CAD dengan peran dan material yang dikenal", () => {
    const { size, json } = readGltfJson();
    const nodes = json.nodes as { extras: { part: string; material: string; arm?: number; source: string } }[];
    const materials = ["plate", "armRed", "armBlue", "gear", "carbon", "cap", "housing", "mount", "rotor", "shaft"];

    expect(size).toBeLessThan(600_000);
    expect(json.extensionsRequired).toContain("EXT_meshopt_compression");
    expect(nodes).toHaveLength(26);
    for (const { extras } of nodes) {
      expect(["frame", "arms", "landingGear", "seedMagazine", "rotaryChamber"]).toContain(extras.part);
      expect(materials).toContain(extras.material);
    }
    const parts = new Set(nodes.map((node) => node.extras.source));
    for (const name of ["magazine print bissmillah", "chamber small 2.0", "crab lag drone", "Frame_Chasis_Superior_Predeterminado"]) {
      expect(parts).toContain(name);
    }
  });

  it("empat lengan terpetakan ke ARM_LAYOUT: merah di kanan (0, 1), biru di kiri (2, 3)", () => {
    const arms = (readGltfJson().json.nodes as { extras: { part: string; material: string; arm?: number } }[])
      .filter((node) => node.extras.part === "arms")
      .map((node) => node.extras)
      .sort((a, b) => a.arm! - b.arm!);
    expect(arms.map((arm) => arm.arm)).toEqual([0, 1, 2, 3]);
    expect(arms.map((arm) => arm.material)).toEqual(["armRed", "armRed", "armBlue", "armBlue"]);
  });

  it("bola benih muat di dalam rotor dan magazine asli", () => {
    for (const [x, y] of ROTOR_POCKETS) {
      expect(Math.hypot(x, y) + DIM.ballRadius).toBeLessThan(DIM.drumRadius);
    }
    const magazine = seedSlots().slice(6);
    for (const slot of magazine) {
      expect(Math.abs(slot.x - DIM.boxCenterX) + DIM.ballRadius).toBeLessThanOrEqual(60);
      expect(slot.y - DIM.ballRadius).toBeGreaterThan(DIM.boxFloorY);
      expect(slot.y + DIM.ballRadius).toBeLessThan(-51); // bibir atas magazine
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
