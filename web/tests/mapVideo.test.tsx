import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MapPage } from "../src/pages/MapPage";
import { VideoPage } from "../src/pages/VideoPage";
import { useDroneStore } from "../src/store/droneStore";
import type { DroneStatus } from "../src/types";

// Leaflet tidak berjalan di jsdom; peta asli dicek di browser.
vi.mock("../src/components/map/DroneMap", () => ({ DroneMap: ({ children }: { children?: unknown }) => <div data-testid="map">{children as never}</div> }));
vi.mock("../src/components/map/DroneMarker", () => ({ DroneMarker: () => <span data-testid="drone-marker" /> }));
vi.mock("../src/components/map/SiteMarker", () => ({ SiteMarker: () => null }));
vi.mock("../src/components/map/FlightPath", () => ({ FlightPath: () => null }));
vi.mock("../src/components/map/DropMarkers", () => ({ DropMarkers: () => null }));
vi.mock("../src/components/map/WeatherMarker", () => ({ WeatherMarker: () => <span data-testid="wx-marker" /> }));
vi.mock("../src/hooks/useDropHistory", () => ({ useDropHistory: () => [] }));
vi.mock("../src/hooks/useWeather", () => ({
  useWeather: () => ({ status: "idle", location: null, slots: [], error: null, updatedAt: null, reload: () => undefined }),
}));

beforeEach(() => {
  useDroneStore.setState({ status: null, history: [], stale: false, error: null, client: null, backendOnline: false, connecting: false, lastStatusAt: 0 });
});

const renderPage = (page: JSX.Element) => render(<MemoryRouter>{page}</MemoryRouter>);

describe("halaman peta", () => {
  it("tanpa GPS: menyatakan posisi belum tersedia dan tidak menggambar drone", () => {
    renderPage(<MapPage />);
    expect(screen.getByText(/Peta di titik pantau ITENAS/)).toBeInTheDocument();
    expect(screen.queryByTestId("drone-marker")).not.toBeInTheDocument();
    expect(screen.getByText("Telemetri tidak tersedia")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ekspor PDF" })).toBeDisabled();
    expect(screen.queryByRole("link", { name: /detail/i })).not.toBeInTheDocument();
  });

  it("dengan GPS: drone digambar dan koordinat asli ditampilkan", () => {
    useDroneStore.setState({ status: { lat: -6.897051, lon: 107.636681, gps_fix: 3, satellites: 12, mode: "AUTO", armed: false } as DroneStatus });
    renderPage(<MapPage />);
    expect(screen.getByTestId("drone-marker")).toBeInTheDocument();
    expect(screen.getByText("-6.897051, 107.636681")).toBeInTheDocument();
    expect(screen.queryByText(/GPS belum tersedia/)).not.toBeInTheDocument();
  });

  it("toggle cuaca dan grafik bekerja", () => {
    renderPage(<MapPage />);
    const weather = screen.getByRole("button", { name: "Cuaca" });
    expect(weather).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("wx-marker")).toBeInTheDocument();
    fireEvent.click(weather);
    expect(screen.queryByTestId("wx-marker")).not.toBeInTheDocument();
    // Profil jalur tampil sejak awal dan bisa disembunyikan.
    expect(screen.getByRole("heading", { name: "Profil jalur" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Grafik" }));
    expect(screen.queryByRole("heading", { name: "Profil jalur" })).not.toBeInTheDocument();
  });
});

describe("halaman kamera", () => {
  it("stream gagal: empty state informatif dan bisa dicoba lagi", () => {
    renderPage(<VideoPage />);
    const img = screen.getByAltText("Pratinjau kamera");
    expect(img).toHaveAttribute("src", "http://localhost:8000/video");
    expect(screen.getAllByText("Menyambungkan").length).toBeGreaterThan(0);
    fireEvent.error(img);
    expect(screen.getByText("Kamera tidak mengirim gambar")).toBeInTheDocument();
    expect(screen.getAllByText("Stream gagal dibuka").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(screen.getByAltText("Pratinjau kamera")).toHaveAttribute("src", "http://localhost:8000/video?retry=1");
  });

  it("overlay telemetri hanya tampil saat gambar benar-benar diterima", () => {
    renderPage(<VideoPage />);
    expect(screen.queryByLabelText("Telemetri di atas video")).not.toBeInTheDocument();
    fireEvent.load(screen.getByAltText("Pratinjau kamera"));
    expect(screen.getByLabelText("Telemetri di atas video")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Overlay telemetri" }));
    expect(screen.queryByLabelText("Telemetri di atas video")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Layar penuh" })).toBeInTheDocument();
  });
});
