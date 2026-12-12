import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SettingsPage } from "../src/pages/SettingsPage";
import { WeatherPage } from "../src/pages/WeatherPage";
import { ThrusterDetailPage } from "../src/pages/detail/ThrusterDetail";
import { StatusDetailPage } from "../src/pages/detail/StatusDetail";
import { useDroneStore } from "../src/store/droneStore";
import { useSettingsStore } from "../src/store/settingsStore";
import type { BmkgSlot } from "../src/api/bmkg";
import type { DroneStatus } from "../src/types";

const slot: BmkgSlot = {
  datetime: "2099-01-01T00:00:00Z",
  t: 24,
  tcc: 40,
  tp: 0,
  weather: 1,
  weather_desc: "Cerah Berawan",
  weather_desc_en: "Partly Cloudy",
  wd_deg: 90,
  wd: "E",
  wd_to: "W",
  ws: 8,
  hu: 70,
  vs: 20000,
  vs_text: "> 10 km",
  time_index: "0-1",
  analysis_date: "2098-12-31T12:00:00",
  image: null,
  utc_datetime: "2099-01-01 00:00:00",
  local_datetime: "2099-01-01 07:00:00",
};

vi.mock("../src/hooks/useWeather", () => ({
  useWeather: () => ({
    status: "ready",
    location: { adm1: "32", adm2: "", adm3: "", adm4: "32.73", provinsi: "Jawa Barat", kotkab: "Kota Bandung", kecamatan: "Cibeunying", desa: "Neglasari", lat: -6.9, lon: 107.6 },
    slots: [slot],
    error: null,
    updatedAt: 0,
    reload: () => undefined,
  }),
}));

beforeEach(() => {
  useDroneStore.setState({ status: null, client: null, backendOnline: false, error: null, connecting: false, lastStatusAt: 0 });
  useSettingsStore.setState({ apiUrl: "http://localhost:8000", password: "rahasia", weatherUseManual: false, weatherLat: "", weatherLon: "" });
});

const renderPage = (page: JSX.Element) => render(<MemoryRouter>{page}</MemoryRouter>);

describe("pengaturan", () => {
  it("password tidak tampil plaintext dan tidak ada tombol simpan palsu", () => {
    renderPage(<SettingsPage />);
    expect(screen.getByLabelText("Password MQTT")).toHaveAttribute("type", "password");
    expect(screen.queryByRole("button", { name: "Simpan" })).not.toBeInTheDocument();
    expect(screen.getByText(/Tersimpan otomatis di browser ini/)).toBeInTheDocument();
  });

  it("validasi alamat API dan koordinat manual", () => {
    renderPage(<SettingsPage />);
    fireEvent.change(screen.getByLabelText("Alamat API"), { target: { value: "bukan url" } });
    expect(screen.getByText(/Alamat belum valid/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Gunakan koordinat manual/));
    expect(screen.getByText(/Isi latitude/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Latitude"), { target: { value: "-6.9" } });
    fireEvent.change(screen.getByLabelText("Longitude"), { target: { value: "107.6" } });
    expect(screen.queryByText(/Isi latitude/)).not.toBeInTheDocument();
  });
});

describe("cuaca", () => {
  it("kondisi utama, angin, risiko, dan atribusi BMKG", () => {
    renderPage(<WeatherPage />);
    expect(screen.getAllByText("Cerah Berawan").length).toBeGreaterThan(0);
    expect(screen.getByText(/Neglasari, Cibeunying/)).toBeInTheDocument();
    expect(screen.getAllByText(/8 km\/jam dari/).length).toBeGreaterThan(0);
    expect(screen.getByText("Aman untuk terbang")).toBeInTheDocument();
    expect(screen.getByText(/Sumber: BMKG/)).toBeInTheDocument();
    expect(screen.getByText(/Lokasi default: ITENAS Bandung/)).toBeInTheDocument();
  });
});

describe("detail", () => {
  it("thruster tanpa telemetri tidak menyatakan tes diizinkan", () => {
    render(<ThrusterDetailPage />);
    expect(screen.getByText("TIDAK DIKETAHUI")).toBeInTheDocument();
    expect(screen.queryByText("DIIZINKAN")).not.toBeInTheDocument();
  });

  it("status tidak lagi memberi label Phase pada nilai GPS fix", () => {
    useDroneStore.setState({
      status: { connected: true, mode: "LOITER", armed: false, gps_fix: 3, satellites: 10, lat: -6.9, lon: 107.6, battery: { remaining_percent: 70, avg_current: 1 }, motors: [] } as unknown as DroneStatus,
    });
    render(<StatusDetailPage />);
    expect(screen.queryByText("Phase")).not.toBeInTheDocument();
    expect(screen.getByText("GPS fix")).toBeInTheDocument();
  });
});

describe("pengaturan data overview", () => {
  it("tombol on/off menyimpan pilihan dan bisa disetel ulang", () => {
    useSettingsStore.setState({ overviewHidden: [] });
    renderPage(<SettingsPage />);
    const battery = screen.getByRole("switch", { name: /Daya/ });
    expect(battery).toHaveAttribute("aria-checked", "true");
    fireEvent.click(battery);
    expect(battery).toHaveAttribute("aria-checked", "false");
    expect(useSettingsStore.getState().overviewHidden).toEqual(["battery"]);
    expect(screen.getByText("10 dari 11 data tampil")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan semua" }));
    expect(useSettingsStore.getState().overviewHidden).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Sembunyikan semua" }));
    expect(screen.getByText("0 dari 11 data tampil")).toBeInTheDocument();
    useSettingsStore.setState({ overviewHidden: [] });
  });
});
