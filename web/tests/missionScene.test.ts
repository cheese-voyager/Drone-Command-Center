import { describe, expect, it } from "vitest";
import { LANDING_THEMES } from "../src/pages/landing/scene/theme";
import { MISSION_CREW, MISSION_GROUND_Y } from "../src/pages/landing/scene/worlds/mission/missionCrewData";

describe("mission scene", () => {
  it("menempatkan tiga pekerja dekoratif di area misi", () => {
    expect(MISSION_CREW).toHaveLength(3);
    expect(new Set(MISSION_CREW.map((worker) => worker.id)).size).toBe(3);
    expect(MISSION_CREW.filter((worker) => worker.id.startsWith("petani"))).toHaveLength(2);
    expect(MISSION_CREW.some((worker) => worker.id === "pilot")).toBe(true);
    expect(MISSION_CREW.every((worker) => worker.groundY === MISSION_GROUND_Y)).toBe(true);
    expect(new Set(MISSION_CREW.map((worker) => worker.position.join(","))).size).toBe(3);
  });

  it("menyalakan sorot drone hanya saat sore dan malam", () => {
    expect(LANDING_THEMES.day.droneLight.intensity).toBe(0);
    expect(LANDING_THEMES.day.droneLight.beamOpacity).toBe(0);
    expect(LANDING_THEMES.sunset.droneLight.intensity).toBeGreaterThan(0);
    expect(LANDING_THEMES.night.droneLight.intensity).toBeGreaterThan(
      LANDING_THEMES.sunset.droneLight.intensity,
    );
    expect(LANDING_THEMES.night.droneLight.beamOpacity).toBeGreaterThan(
      LANDING_THEMES.sunset.droneLight.beamOpacity,
    );
  });
});
