import { describe, expect, it } from "vitest";
import { HOME_CAMERA, MISSION_CAMERA_TARGET, OVERVIEW_CAMERA_TARGET, smoothUnitProgress } from "../src/pages/landing/scene/core/missionFlight";

describe("landing camera config", () => {
  it("keeps HOME camera locked", () => {
    expect(HOME_CAMERA.yaw).toBeCloseTo(Math.PI / 4, 6);
    expect(HOME_CAMERA.pitch).toBeCloseTo(Math.PI / 5.5, 6);
    expect(HOME_CAMERA.zoom).toBe(32);
  });

  it("exposes per-world camera targets", () => {
    expect(OVERVIEW_CAMERA_TARGET).toEqual([0.8, -0.6]);
    expect(MISSION_CAMERA_TARGET).toEqual([0, 0]);
  });

  it("smooths progress for transitions", () => {
    expect(smoothUnitProgress(0)).toBe(0);
    expect(smoothUnitProgress(0.5)).toBeCloseTo(0.5, 6);
    expect(smoothUnitProgress(1)).toBe(1);
  });
});

