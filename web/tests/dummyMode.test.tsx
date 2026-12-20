import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { createDummyClient } from "../src/api/dummyDrone";
import { createDroneClient, type DroneStatus, type DropRecord } from "../src/api/droneMqtt";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../src/components/ui/Toast";
import { SettingsPage } from "../src/pages/SettingsPage";
import { DroneProvider } from "../src/components/layout/DroneProvider";
import { LiveVideo } from "../src/components/video/LiveVideo";
import { useDropHistory } from "../src/hooks/useDropHistory";
import { useDroneStore } from "../src/store/droneStore";
import { useFlightLogStore } from "../src/store/flightLogStore";
import { useSettingsStore } from "../src/store/settingsStore";
import { distanceKm } from "../src/utils/geo";

vi.mock("../src/api/droneMqtt", async (original) => ({ ...(await original<typeof import("../src/api/droneMqtt")>()), createDroneClient: vi.fn() }));

const realStatus = { connected: true, armed: true, mode: "REAL", lat: -7, lon: 108, alt: 5, speed: 1, battery: { remaining_percent: 60, low: false }, seed: { loaded: 10, dropped: 0, remaining: 10 } } as DroneStatus;
let emitReal: (status: DroneStatus) => void;
const closeReal = vi.fn();
const fetchMock = vi.fn(() => Promise.resolve(new Response("[]")));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockClear();
  closeReal.mockClear();
  vi.mocked(createDroneClient).mockReset();
  vi.mocked(createDroneClient).mockImplementation(async () => ({
    info: {} as never,
    onStatus: (cb) => void (emitReal = cb),
    onOnline: (cb) => cb(true),
    onDrop: () => undefined,
    send: vi.fn(),
    close: closeReal,
  }));
  useSettingsStore.setState({ dummyMode: false });
  useDroneStore.getState().resetSession();
  useFlightLogStore.getState().clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  useSettingsStore.setState({ dummyMode: false });
});

describe("drone simulasi", () => {
  it("mengirim telemetri lengkap yang bergerak sesuai kecepatannya", () => {
    const client = createDummyClient();
    const seen: DroneStatus[] = [];
    client.onStatus((s) => seen.push(s));
    vi.advanceTimersByTime(10_000);
    client.close();
    vi.advanceTimersByTime(5000);
    expect(seen).toHaveLength(11);
    for (const key of ["lat", "lon", "alt", "pitch", "roll", "yaw", "speed", "voltage", "current", "gps_fix", "satellites"] as const) expect(Number.isFinite(seen[0][key]), key).toBe(true);
    expect(seen[0].motors).toHaveLength(4);
    const metres = distanceKm(seen[4].lat!, seen[4].lon!, seen[5].lat!, seen[5].lon!) * 1000;
    expect(metres).toBeCloseTo(seen[4].speed!, 0);
  });

  it("drop mengurangi benih, mengumumkan event, dan ditolak saat habis", async () => {
    const client = createDummyClient();
    const events: DropRecord[] = [];
    client.onDrop((d) => events.push(d));
    const before = client.simulatedDrops!().length;
    await client.send("seed-load", { loaded: 1 });
    await client.send("drop");
    expect(events).toHaveLength(1);
    expect(client.simulatedDrops!()).toHaveLength(before + 1);
    await expect(client.send("drop")).rejects.toMatchObject({ code: "not_enough_seeds" });
    await expect(client.send("thruster-test", { target: "motor_1", thrust_percent: 10, duration_s: 1 })).rejects.toMatchObject({ code: "drone_armed" });
  });
});

describe("pergantian mode data", () => {
  function Drops() {
    return <p>drop: {useDropHistory(useDroneStore((s) => s.lastDrop)).length}</p>;
  }
  const flush = () => act(async () => vi.advanceTimersByTimeAsync(0));
  const mount = async () => {
    render(
      <DroneProvider>
        <Drops />
      </DroneProvider>,
    );
    await flush();
  };

  it("nyata ke simulasi: data lama dikosongkan, koneksi ditutup, pesan terlambat dibuang", async () => {
    await mount();
    act(() => emitReal(realStatus));
    act(() => useDroneStore.getState().setPreflightDone());
    expect(useDroneStore.getState().status?.mode).toBe("REAL");
    fetchMock.mockClear();

    act(() => useSettingsStore.getState().setDummyMode(true));
    await flush();
    expect(closeReal).toHaveBeenCalled();
    act(() => emitReal(realStatus));
    const state = useDroneStore.getState();
    expect(state.status?.mode).toBe("GUIDED");
    expect(state.history.every((s) => s.mode === "GUIDED")).toBe(true);
    expect(state.preflightDone).toBe(false);
    expect(screen.getByText("drop: 6")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("simulasi ke nyata: tidak ada sisa data simulasi", async () => {
    useSettingsStore.setState({ dummyMode: true });
    await mount();
    expect(createDroneClient).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(useDroneStore.getState().history.length).toBeGreaterThan(3);

    act(() => useSettingsStore.getState().setDummyMode(false));
    await flush();
    const state = useDroneStore.getState();
    expect(createDroneClient).toHaveBeenCalledTimes(1);
    expect(state.status).toBeNull();
    expect(state.history).toEqual([]);
    expect(screen.getByText("drop: 0")).toBeInTheDocument();
  });

  it("koneksi nyata yang selesai setelah mode berganti langsung ditutup", async () => {
    let finish: (client: never) => void = () => undefined;
    vi.mocked(createDroneClient).mockImplementation(() => new Promise((r) => (finish = r)));
    await mount();
    act(() => useSettingsStore.getState().setDummyMode(true));
    await act(async () => finish({ close: closeReal } as never));
    expect(closeReal).toHaveBeenCalled();
    expect(useDroneStore.getState().client?.info.host).toBe("simulasi");
  });

  it("riwayat terbang tersimpan hanya dari drone nyata", async () => {
    useSettingsStore.setState({ dummyMode: true });
    await mount();
    await act(async () => vi.advanceTimersByTimeAsync(10_000));
    expect(useFlightLogStore.getState().active).toBeNull();

    act(() => useSettingsStore.getState().setDummyMode(false));
    await flush();
    act(() => emitReal(realStatus));
    expect(useFlightLogStore.getState().active?.points[0].lat).toBe(-7);
  });

  it("saklar simulasi terkunci selama drone nyata ARMED", () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <SettingsPage />
        </ToastProvider>
      </MemoryRouter>,
    );
    const toggle = screen.getByRole("checkbox", { name: /Mode simulasi/ });
    expect(toggle).toBeEnabled();
    act(() => useDroneStore.getState().setStatus(realStatus));
    expect(toggle).toBeDisabled();
    act(() => useDroneStore.getState().setStatus({ ...realStatus, armed: false }));
    expect(toggle).toBeEnabled();
  });

  it("mode simulasi tidak ikut tersimpan", () => {
    useSettingsStore.getState().setDummyMode(true);
    expect(JSON.parse(localStorage.getItem("drone-settings")!).state.dummyMode).toBe(false);
  });
});

describe("kamera", () => {
  it("simulasi tidak membuka /video dan menyebut dirinya bukan kamera; mode nyata kembali ke stream", () => {
    useSettingsStore.setState({ dummyMode: true });
    const onState = vi.fn();
    const { container } = render(<LiveVideo onStateChange={onState} />);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText(/SIMULASI, BUKAN KAMERA/)).toBeInTheDocument();
    expect(onState).toHaveBeenLastCalledWith("simulated");
    act(() => useSettingsStore.getState().setDummyMode(false));
    expect(container.querySelector("img")?.getAttribute("src")).toMatch(/\/video$/);
    expect(onState).toHaveBeenLastCalledWith("connecting");
  });
});
