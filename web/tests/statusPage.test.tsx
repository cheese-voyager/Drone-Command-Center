import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MissionPlannerGroups } from "../src/components/status/MissionPlannerGroups";
import { useDroneStore } from "../src/store/droneStore";
import type { DroneStatus } from "../src/types";

const status = {
  connected: true,
  armed: false,
  battery: { remaining_percent: 80 },
  seed: { remaining: 90 },
  time: { utc: "2026-01-01T00:00:00Z" },
  mission: {
    current_wp: 3,
    total_wp: 4,
    state: "AUTO",
    next_wp_lat: -6.9,
    next_wp_lon: 107.6,
    wp_distance_m: 120,
    target_bearing_deg: 90,
    nav_bearing_deg: 88,
  },
  gps: { fix_type: 6, satellites_visible: 14, rtk_status: "fixed", hdop: 0.8 },
  health: { prearm_ok: true, ekf_ok: true, failsafe: [] },
  link: { rssi: -65, noise: -95 },
  schema_version: 2,
} as unknown as DroneStatus;

beforeEach(() => {
  useDroneStore.setState({
    status: null,
    history: [],
    drops: [],
    backendOnline: false,
    stale: false,
    lastDrop: null,
    error: null,
    connecting: false,
    lastStatusAt: 0,
  });
});

describe("status lengkap", () => {
  it("menyajikan data Mission Planner yang sudah diolah", () => {
    useDroneStore.setState({ status });
    render(<MissionPlannerGroups />);

    expect(screen.getByText("Telemetri terolah")).toBeInTheDocument();
    expect(screen.getByText("Status misi")).toBeInTheDocument();
    expect(screen.getByText("3 / 4")).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByText("RTK fixed")).toBeInTheDocument();
    expect(screen.getAllByText("Sistem sehat").length).toBeGreaterThan(0);
    expect(screen.getByText(/"current_wp": 3/)).toBeInTheDocument();
  });

  it("tanpa data kesehatan: tidak mengaku sehat", () => {
    useDroneStore.setState({ status: { ...status, health: undefined } as unknown as DroneStatus });
    render(<MissionPlannerGroups />);
    expect(screen.queryByText("Sistem sehat")).not.toBeInTheDocument();
    expect(screen.queryByText("Tidak ada failsafe aktif")).not.toBeInTheDocument();
    expect(screen.getAllByText("Belum diketahui").length).toBeGreaterThan(0);
  });
});
