import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DashboardPage } from "../src/pages/DashboardPage";
import { SettingsPage } from "../src/pages/SettingsPage";
import { DEFAULT_LAYOUT, moveWidget, sanitizeLayout, useOverviewWidgets } from "../src/store/overviewWidgetsStore";
import { useDroneStore } from "../src/store/droneStore";
import { dropIndex } from "../src/pages/overview/dropIndex";
import { rowSpans } from "../src/pages/overview/rowSpans";
import { DropsWidget } from "../src/pages/overview/widgets";

vi.mock("../src/components/map/DroneMap", () => ({ DroneMap: () => <div data-testid="map" /> }));
vi.mock("../src/components/drone3d/LazyDroneViewer", () => ({ LazyDroneViewer: () => <div data-testid="model" /> }));
vi.mock("../src/hooks/useWeather", () => ({
  useWeather: () => ({ status: "idle", location: null, slots: [], error: null, updatedAt: null, reload: () => undefined }),
}));

/** Semua widget tampil kecuali tren, untuk menguji pengaturan dengan grid penuh. */
const full = () => DEFAULT_LAYOUT.map((slot) => ({ ...slot, visible: slot.id !== "trend" }));
const visibleIds = () => useOverviewWidgets.getState().layout.filter((s) => s.visible).map((s) => s.id);

beforeEach(() => {
  localStorage.clear();
  useOverviewWidgets.setState({ layout: full(), customizable: true });
  useDroneStore.setState({ status: null, stale: false, error: null, client: null, backendOnline: false, history: [], drops: [], lastDrop: null });
});

describe("susunan widget", () => {
  it("simpanan rusak atau lama dibersihkan, status kritis selalu tampil", () => {
    const layout = sanitizeLayout([
      { id: "seed", size: "xl", visible: false },
      { id: "hacked", size: "s", visible: true },
      { id: "seed", size: "s", visible: true },
      { id: "system", size: "m", visible: false },
    ]);
    expect(layout[0]).toEqual({ id: "seed", size: "s", visible: false });
    expect(layout[1]).toEqual({ id: "system", size: "m", visible: true });
    expect(layout.map((s) => s.id).sort()).toEqual(DEFAULT_LAYOUT.map((s) => s.id).sort());
    expect(sanitizeLayout("bukan array")).toEqual(DEFAULT_LAYOUT);
  });

  it("memindah antar widget tampil tanpa menggeser posisi widget tersembunyi", () => {
    const layout = moveWidget(full(), "attitude", 0);
    expect(layout.filter((s) => s.visible).map((s) => s.id)).toEqual(["attitude", "drone", "map", "flight", "system", "seed", "power", "motors", "drops", "weather"]);
    expect(layout.slice(-1).map((s) => s.id)).toEqual(["trend"]);
    expect(moveWidget(full(), "power", 99).filter((s) => s.visible).slice(-1)[0].id).toBe("power");
  });

  it("status sistem tidak bisa disembunyikan, ukuran hanya yang didukung, tersimpan otomatis", () => {
    const store = useOverviewWidgets.getState();
    store.setVisible("system", false);
    store.setSize("attitude", "l");
    store.setSize("motors", "l");
    const layout = useOverviewWidgets.getState().layout;
    expect(layout.find((s) => s.id === "system")?.visible).toBe(true);
    expect(layout.find((s) => s.id === "attitude")?.size).toBe("s");
    expect(JSON.parse(localStorage.getItem("overview-widgets")!).state.layout.find((s: { id: string }) => s.id === "motors").size).toBe("l");
    useOverviewWidgets.getState().reset();
    expect(useOverviewWidgets.getState().layout).toEqual(DEFAULT_LAYOUT);
  });

  it("peta dan drone 3D bisa diubah ukuran sedang dan lebar, tidak kecil", () => {
    const store = useOverviewWidgets.getState();
    store.setSize("map", "l");
    store.setSize("drone", "s");
    const layout = useOverviewWidgets.getState().layout;
    expect(layout.find((s) => s.id === "map")?.size).toBe("l");
    expect(layout.find((s) => s.id === "drone")?.size).toBe("m");
  });

  it.each([1, 2, 3, 4, 5])("simpanan v%i (susunan lama) diganti default, pilihan tombol atur tetap", async (version) => {
    localStorage.setItem("overview-widgets", JSON.stringify({ state: { layout: [{ id: "power", size: "m", visible: true }], customizable: false }, version }));
    await useOverviewWidgets.persist.rehydrate();
    const state = useOverviewWidgets.getState();
    expect(state.layout).toEqual(DEFAULT_LAYOUT);
    expect(state.customizable).toBe(false);
  });
});

describe("lebar kolom dan migrasi v7", () => {
  const shown = DEFAULT_LAYOUT.filter((slot) => slot.visible);

  it("default: 42/58, empat kartu, tiga kartu, cuaca selebar halaman; tanpa lubang saat disembunyikan", () => {
    expect(rowSpans(shown)).toEqual([5, 7, 3, 3, 3, 3, 4, 4, 4, 12]);
    expect(rowSpans(shown, true)).toEqual([5, 7, 6, 6, 6, 6, 6, 6, 12, 12]);
// Peta disembunyikan: drone berbagi baris dengan dua kartu dan mengisi sisanya.
    expect(rowSpans(shown.filter((slot) => slot.id !== "map"))).toEqual([5, 4, 3, 3, 3, 3, 3, 12, 12]);
    expect(rowSpans([])).toEqual([]);
  });

  it("susunan v6 yang masih default diganti, yang diatur pengguna dipertahankan", async () => {
    const v6 = DEFAULT_LAYOUT.map((slot) => (slot.id === "weather" ? { ...slot, size: "s" as const } : { ...slot }));
    const load = async (layout: typeof v6) => {
      localStorage.setItem("overview-widgets", JSON.stringify({ state: { layout, customizable: true }, version: 6 }));
      await useOverviewWidgets.persist.rehydrate();
      return useOverviewWidgets.getState().layout;
    };
    expect(await load(v6)).toEqual(DEFAULT_LAYOUT);
    const custom = moveWidget(v6, "drops", 0);
    expect(await load(custom)).toEqual(custom);
  });
});

const renderOverview = () =>
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );

describe("atur widget di overview", () => {
  it("menyembunyikan, menambah, mengubah ukuran, dan memindah dengan keyboard", () => {
    const { container } = renderOverview();
    fireEvent.click(screen.getByRole("button", { name: "Atur widget" }));
    expect(screen.getByRole("region", { name: "Atur widget" })).toBeInTheDocument();
    // Peta dan drone ikut diatur seperti widget lain.
    expect(screen.getByRole("group", { name: "Atur widget Peta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sembunyikan Drone 3D" })).toBeInTheDocument();

    // Status kritis tidak punya tombol sembunyikan.
    expect(screen.queryByRole("button", { name: "Sembunyikan Status sistem" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("group", { name: "Atur widget Status sistem" })).getByText("Selalu tampil")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sembunyikan Benih" }));
    expect(container.querySelector('[data-widget="seed"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tambah Benih" }));
    expect(container.querySelector('[data-widget="seed"]')).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tambah Tren ketinggian" }));
    expect(container.querySelector('[data-widget="trend"]')).not.toBeNull();

    const sizes = screen.getByRole("group", { name: "Ukuran Output motor" });
    fireEvent.click(within(sizes).getByRole("button", { name: "Ukuran lebar" }));
    expect(container.querySelector('[data-widget="motors"]')).toHaveAttribute("data-size", "l");
    expect(within(sizes).getByRole("button", { name: "Ukuran lebar" })).toHaveAttribute("aria-pressed", "true");

    const grip = screen.getByRole("button", { name: /^Pindahkan Attitude IMU/ });
    fireEvent.keyDown(grip, { key: "Home" });
    expect(visibleIds()[0]).toBe("attitude");
    fireEvent.keyDown(screen.getByRole("button", { name: /^Pindahkan Attitude IMU/ }), { key: "ArrowRight" });
    expect(visibleIds()[1]).toBe("attitude");
    expect(screen.getByText("Attitude IMU di posisi 2 dari 11.")).toBeInTheDocument();

    // Isi widget hanya pratinjau saat mengatur.
    expect(container.querySelector('[data-widget="power"] .ov-w__body')).toHaveAttribute("inert");
    fireEvent.keyDown(grip, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Atur widget" })).toBeInTheDocument();
    expect(container.querySelector('[data-widget="power"] .ov-w__body')).not.toHaveAttribute("inert");
  });

  it("reset default lewat dialog konfirmasi", async () => {
    useOverviewWidgets.getState().setVisible("weather", false);
    renderOverview();
    fireEvent.click(screen.getByRole("button", { name: "Atur widget" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset default" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Reset susunan" })));
    expect(useOverviewWidgets.getState().layout).toEqual(DEFAULT_LAYOUT);
  });

  it("tombol atur hilang bila dimatikan di pengaturan, susunan tersimpan tetap dipakai", () => {
    useOverviewWidgets.getState().setVisible("weather", false);
    useOverviewWidgets.getState().setCustomizable(false);
    const { container } = renderOverview();
    expect(screen.queryByRole("button", { name: "Atur widget" })).not.toBeInTheDocument();
    expect(container.querySelector('[data-widget="weather"]')).toBeNull();
  });
});

describe("pengaturan widget", () => {
  it("toggle tombol atur, tampil per widget, status kritis terkunci, reset", () => {
    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText(/Tampilkan tombol Atur widget/));
    expect(useOverviewWidgets.getState().customizable).toBe(false);
    expect(screen.getByRole("checkbox", { name: /Status sistem/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: /Tren ketinggian/ }));
    expect(useOverviewWidgets.getState().layout.find((s) => s.id === "trend")?.visible).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Reset susunan default" }));
    // Sama dengan Overview: reset menunggu konfirmasi.
    expect(useOverviewWidgets.getState().layout).not.toEqual(DEFAULT_LAYOUT);
    fireEvent.click(screen.getByRole("button", { name: "Reset susunan" }));
    expect(useOverviewWidgets.getState().layout).toEqual(DEFAULT_LAYOUT);
    expect(screen.getByText("Susunan kembali ke default.")).toBeInTheDocument();
  });
});

describe("perbaikan audit 002", () => {
  it("dropIndex: urutan baca pada grid berukuran campuran", () => {
    // Baris 1: power (lebar 6, tinggi 300) | seed (3, tinggi 120) | system (3, tinggi 200). Baris 2 mulai y=320: motors.
    const boxes = [
      { id: "power" as const, top: 0, bottom: 300, left: 0, right: 600 },
      { id: "seed" as const, top: 0, bottom: 120, left: 620, right: 900 },
      { id: "system" as const, top: 0, bottom: 200, left: 920, right: 1200 },
      { id: "motors" as const, top: 320, bottom: 500, left: 0, right: 300 },
    ];
    expect(dropIndex(boxes, "motors", 50, 50)).toBe(0); // kiri atas
    expect(dropIndex(boxes, "motors", 1100, 50)).toBe(3); // kanan system
    // Di bawah seed yang pendek tapi masih dalam pita baris 1: tetap sebaris, bukan dianggap baris berikutnya.
    expect(dropIndex(boxes, "motors", 700, 250)).toBe(1);
    expect(dropIndex(boxes, "power", 100, 400)).toBe(2); // baris 2, kiri titik tengah motors
    expect(dropIndex(boxes, "power", 200, 400)).toBe(3); // baris 2, kanan titik tengah motors
    expect(dropIndex(boxes, "power", 200, 310)).toBe(2); // sela antarbaris dihitung sesudah baris 1
  });

  it("menyembunyikan lewat keyboard memindah fokus ke pegangan widget berikutnya", () => {
    renderOverview();
    fireEvent.click(screen.getByRole("button", { name: "Atur widget" }));
    fireEvent.click(screen.getByRole("button", { name: "Sembunyikan Benih" }));
    expect(document.activeElement).toHaveAccessibleName(/^Pindahkan Daya/);
    expect(screen.getByText("Benih disembunyikan. Tersedia lagi di Tambah widget.")).toBeInTheDocument();
    // Widget terakhir: fokus mundur ke sebelumnya.
    fireEvent.click(screen.getByRole("button", { name: "Sembunyikan Cuaca" }));
    expect(document.activeElement).toHaveAccessibleName(/^Pindahkan Drop terakhir/);
    fireEvent.click(screen.getByRole("button", { name: "Tambah Benih" }));
    expect(document.activeElement).toHaveAccessibleName(/^Pindahkan Benih/);
  });

  it("Drop terakhir membedakan gagal dimuat dari belum ada drop", () => {
    const client = {} as never;
    const view = (dropsStatus: "loading" | "ok" | "error") => {
      useDroneStore.setState({ client, dropsStatus });
      return render(
        <MemoryRouter>
          <DropsWidget />
        </MemoryRouter>,
      );
    };
    // Render langsung memicu fetch nyata; status di-set ulang sesudahnya untuk tiap kasus.
    const a = view("ok");
    act(() => useDroneStore.setState({ dropsStatus: "error", drops: [] }));
    expect(screen.getByText("Riwayat drop gagal dimuat")).toBeInTheDocument();
    expect(screen.getByText("Belum ada drop.")).toBeInTheDocument();
    act(() => useDroneStore.setState({ dropsStatus: "ok", drops: [] }));
    expect(screen.queryByText("Riwayat drop gagal dimuat")).not.toBeInTheDocument();
    expect(screen.getByText("Belum ada drop.")).toBeInTheDocument();
    a.unmount();
  });
});
