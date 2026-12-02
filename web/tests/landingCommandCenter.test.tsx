import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { LandingPage } from "../src/pages/LandingPage";

vi.mock("../src/hooks/useWebGLSupport", () => ({ useWebGLSupport: () => false }));

beforeEach(() => {
  window.localStorage.clear();
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="route-path">{location.pathname}</span>;
}

function renderLanding() {
  return render(
    <MemoryRouter>
      <LandingPage />
      <LocationProbe />
    </MemoryRouter>,
  );
}

describe("landing command center", () => {
  it("menampilkan command center digital twin tanpa live, guide, dan telemetri", () => {
    renderLanding();

    expect(screen.getByTestId("lp3d-title")).toHaveTextContent("Command center reboisasi");
    expect(
      screen.getByRole("img", { name: "Ilustrasi statis digital twin lahan reboisasi dengan drone" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Pemandu Astra Versa" })).not.toBeInTheDocument();
    expect(screen.queryByText(/^LIVE/)).not.toBeInTheDocument();
    expect(screen.queryByText("Baterai")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Masuk Dashboard" })).toHaveAttribute("href", "/dashboard");
  });

  it("mengubah mode landing lewat sidebar", async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole("button", { name: "Misi" }));

    expect(screen.getByRole("button", { name: "Misi" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByTestId("lp3d-title")).toHaveTextContent("Setiap langkah terlihat");
    expect(screen.getAllByTestId("lp3d-stage")).toHaveLength(1);
  });

  it("membuka laboratorium full screen lalu kembali lewat Overview", async () => {
    const user = userEvent.setup();
    renderLanding();

    expect(screen.queryByRole("button", { name: "Aset" })).not.toBeInTheDocument();
    expect(screen.getByTestId("route-path")).toHaveTextContent("/");

    await user.click(screen.getByRole("button", { name: "Tim" }));

    expect(screen.getByTestId("route-path")).toHaveTextContent("/");
    expect(screen.getByTestId("lp3d-lab-screen")).toBeInTheDocument();
    expect(screen.getByTestId("lab-fallback")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Masuk Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getAllByTestId("lp3d-stage")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /tutup laboratorium/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Overview" }));

    expect(screen.getByTestId("route-path")).toHaveTextContent("/");
    expect(screen.queryByTestId("lp3d-lab-screen")).not.toBeInTheDocument();
    expect(screen.getByTestId("lp3d-title")).toHaveTextContent("Command center reboisasi");
  });

  it("bisa menutup dan membuka sidebar mode", async () => {
    const user = userEvent.setup();
    renderLanding();

    expect(screen.getByRole("button", { name: "Misi" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tutup navigasi mode" }));

    expect(screen.queryByRole("button", { name: "Misi" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Buka navigasi mode" }));

    expect(screen.getByRole("button", { name: "Misi" })).toBeInTheDocument();
  });

  it("menampilkan informasi kamera tetap tanpa kontrol rotasi atau reset", async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole("button", { name: "Kontrol" }));

    expect(screen.getByRole("button", { name: "Kontrol" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("Sudut kamera dikunci agar Overview dan Misi tetap selaras.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Putar 45°" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reset tampilan" })).not.toBeInTheDocument();
  });

  it("mengganti seluruh teks landing ke Bahasa Inggris", async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole("button", { name: "EN" }));

    expect(screen.getByTestId("lp3d-title")).toHaveTextContent("Reforestation command center");
    expect(
      screen.getByRole("img", { name: "Static illustration of the reforestation field digital twin with a drone" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Battery")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Team" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Assets" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Dashboard" })).toHaveAttribute("href", "/dashboard");
  });
});
