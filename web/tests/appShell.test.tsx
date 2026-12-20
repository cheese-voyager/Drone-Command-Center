import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, matchRoutes } from "react-router-dom";
import { AppLayout } from "../src/components/layout/AppLayout";
import { NAV_ITEMS, itemForPath } from "../src/components/layout/navigation";
import { armState, fmtAge, linkRows, summarizeLinks, type LinkSnapshot } from "../src/components/layout/linkHealth";
import { routes } from "../src/routes";
import { useDroneStore } from "../src/store/droneStore";
import type { DroneStatus } from "../src/types";

const base: LinkSnapshot = {
  error: null,
  connecting: false,
  client: true,
  backendOnline: true,
  hasStatus: true,
  pixhawk: true,
  armed: false,
  stale: false,
  lastStatusAt: 1_000_000,
};

function resolves(path: string): boolean {
  const matches = matchRoutes(routes, path);
  return Boolean(matches && matches[matches.length - 1].route.path !== "*");
}

function renderShell(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="*" element={<p>Isi halaman</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useDroneStore.setState({ status: null, client: null, backendOnline: false, stale: false, error: null, connecting: false, lastStatusAt: 0 });
});

describe("status tautan", () => {
  it("ringkasan mengikuti tingkat keparahan", () => {
    expect(summarizeLinks({ ...base, error: "x" }).tone).toBe("danger");
    expect(summarizeLinks({ ...base, client: false, connecting: true }).label).toBe("Menghubungkan");
    expect(summarizeLinks({ ...base, client: false }).tone).toBe("offline");
    expect(summarizeLinks({ ...base, backendOnline: false }).label).toBe("Backend offline");
    expect(summarizeLinks({ ...base, hasStatus: false }).label).toBe("Menunggu telemetri");
    expect(summarizeLinks({ ...base, pixhawk: false }).label).toBe("Pixhawk terputus");
    expect(summarizeLinks({ ...base, stale: true }).tone).toBe("warn");
    expect(summarizeLinks(base)).toEqual({ tone: "ok", label: "Tautan normal" });
  });

  it("tanpa telemetri, Pixhawk dan arm tidak diketahui (bukan status palsu)", () => {
    const rows = linkRows({ ...base, hasStatus: false }, 1_000_000);
    expect(rows.find((r) => r.key === "pixhawk")?.value).toBe("Tidak diketahui");
    expect(rows.find((r) => r.key === "telemetry")?.tone).toBe("offline");
    expect(armState({ hasStatus: false, armed: false }).label).toBe("Arm tidak diketahui");
    expect(armState({ hasStatus: true, armed: true })).toEqual({ tone: "danger", label: "ARMED" });
    expect(armState({ hasStatus: true, armed: false }).tone).toBe("ok");
  });

  it("umur telemetri terbaca", () => {
    expect(fmtAge(0, 5000)).toBe("belum pernah");
    expect(fmtAge(10_000, 10_500)).toBe("baru saja");
    expect(fmtAge(10_000, 25_000)).toBe("15 dtk lalu");
    expect(fmtAge(10_000, 190_000)).toBe("3 mnt lalu");
  });
});

describe("routing shell", () => {
  it("setiap tujuan navigasi adalah rute yang ada", () => {
    for (const item of NAV_ITEMS) expect(resolves(item.to), item.to).toBe(true);
    expect(resolves("/home")).toBe(true);
    expect(resolves("/status")).toBe(true);
  });

  it("bookmark halaman detail lama dialihkan, bukan 404", () => {
    expect(resolves("/detail/baterai")).toBe(true);
  });

  it("setiap rute dashboard punya satu tautan langsung di navbar (tanpa submenu)", () => {
    for (const path of ["/dashboard", "/map", "/drop", "/video", "/thruster", "/battery", "/seed", "/flights", "/analytics", "/weather", "/settings"]) {
      expect(itemForPath(path), path).toBeDefined();
    }
    expect(NAV_ITEMS.slice(0, 5).map((item) => item.label)).toEqual(["Overview", "Battery", "Dropper", "Mission Map", "Flight Data"]);
    expect(NAV_ITEMS[NAV_ITEMS.length - 1].label).toBe("Settings");
  });
});

describe("application shell", () => {
  it("menampilkan navbar datar, keselamatan, dan utilitas", () => {
    renderShell("/drop");
    const main = screen.getByRole("navigation", { name: "Navigasi utama" });
    expect(within(main).getAllByRole("link")).toHaveLength(NAV_ITEMS.length);
    expect(within(main).getByRole("link", { name: "Dropper" })).toHaveAttribute("aria-current", "page");
    expect(within(main).getByRole("link", { name: "Camera" })).toHaveAttribute("href", "/video");
    expect(within(main).getByRole("link", { name: "Mission Map" })).toHaveAttribute("href", "/map");
    // Tidak ada sub-navigasi kontekstual.
    expect(screen.queryByRole("navigation", { name: /Navigasi Misi/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Stop darurat" })).toBeInTheDocument();
    expect(screen.getByText("Arm tidak diketahui")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Keluar ke landing page" })).toHaveAttribute("href", "/home");
    expect(screen.getByRole("button", { name: /Ganti ke tema/ })).toBeInTheDocument();
    expect(screen.getByText("Isi halaman")).toBeInTheDocument();
  });

  it("halaman cuaca aktif langsung di navbar", () => {
    renderShell("/weather");
    expect(screen.getByRole("link", { name: "Weather" })).toHaveAttribute("aria-current", "page");
  });

  it("rincian status dibuka lewat tombol dan ditutup dengan Escape", () => {
    useDroneStore.setState({
      status: { connected: true, armed: true } as DroneStatus,
      client: {} as never,
      backendOnline: true,
      lastStatusAt: Date.now(),
    });
    renderShell("/dashboard");
    expect(screen.getByText("ARMED")).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /Status tautan/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("MQTT")).toBeVisible();
    expect(screen.getByText("Menerima data")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("tautan yang tidak muat disajikan lewat menu Lainnya, tidak ada yang hilang", () => {
    // Pura-pura delapan tautan muat; sisanya turun ke baris kedua.
    const top = vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
      return [...(this.parentElement?.children ?? [])].indexOf(this) >= 8 ? 64 : 0;
    });
    renderShell("/weather");
    const more = screen.getByRole("button", { name: "Halaman lainnya, sekarang Weather" });
    fireEvent.click(more);
    const menu = document.getElementById("av-navmore")!;
    expect(within(menu).getAllByRole("link").map((link) => link.textContent)).toEqual(NAV_ITEMS.slice(8).map((item) => item.label));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(more).toHaveFocus();
    top.mockRestore();
  });

  it("drawer seluler memuat semua tautan datar dan bisa ditutup", () => {
    renderShell("/map");
    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
    const drawer = screen.getByRole("dialog", { name: "Menu navigasi" });
    for (const item of NAV_ITEMS) expect(within(drawer).getByRole("link", { name: item.label })).toHaveAttribute("href", item.to);
    expect(within(drawer).getByRole("link", { name: "Motor Test" })).toHaveAttribute("href", "/thruster");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Menu navigasi" })).not.toBeInTheDocument();
  });
});
