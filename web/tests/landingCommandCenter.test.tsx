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

    expect(screen.getByTestId("lp3d-title")).toHaveTextContent("Ekosistem Reboisasi Udara Terpadu");
    expect(
      screen.getByRole("img", { name: "Ilustrasi statis digital twin lahan reboisasi dengan drone" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Pemandu Astra Versa" })).not.toBeInTheDocument();
    expect(screen.queryByText(/^LIVE/)).not.toBeInTheDocument();
    expect(screen.queryByText("Baterai")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Masuk Dashboard" })).toHaveAttribute("href", "/dashboard");
  });

  it("mengubah tema overview pagi, sore, dan malam lewat ikon", async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole("button", { name: "Waktu pencahayaan" }));
    expect(screen.getByRole("menuitemradio", { name: "Pagi" })).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByRole("menuitemradio", { name: "Malam" }));

    await user.click(screen.getByRole("button", { name: "Waktu pencahayaan" }));
    expect(screen.getByRole("menuitemradio", { name: "Malam" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitemradio", { name: "Pagi" })).toHaveAttribute("aria-checked", "false");
  });

  it("mengubah mode landing lewat sidebar", async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole("button", { name: "Misi" }));

    expect(screen.getByRole("button", { name: "Misi" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByTestId("lp3d-title")).toHaveTextContent("Pulihkan lahan kritis");
    expect(screen.getAllByTestId("lp3d-stage")).toHaveLength(1);
  });

  it("memakai kontrol tema yang sama di Misi", async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole("button", { name: "Misi" }));
    await user.click(screen.getByRole("button", { name: "Waktu pencahayaan" }));
    await user.click(screen.getByRole("menuitemradio", { name: "Malam" }));

    await user.click(screen.getByRole("button", { name: "Waktu pencahayaan" }));
    expect(screen.getByRole("menuitemradio", { name: "Malam" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("lp3d-title")).toHaveTextContent("Pulihkan lahan kritis");
  });

  it("memakai kontrol tema yang sama di laboratorium", async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole("button", { name: "Tim" }));
    expect(screen.getByTestId("lp3d-lab-screen")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Waktu pencahayaan" }));
    await user.click(screen.getByRole("menuitemradio", { name: "Malam" }));

    expect(screen.getByTestId("lp3d-lab-screen").closest(".lp3d")).toHaveClass("lp3d--night");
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
    expect(screen.getByTestId("lp3d-title")).toHaveTextContent("Ekosistem Reboisasi Udara Terpadu");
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

  it("membuka mode kontak dengan panel tautan", async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole("button", { name: "Kontak" }));

    expect(screen.getByRole("button", { name: "Kontak" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByTestId("lp3d-contact-screen")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /WhatsApp/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /@astra\.versa/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tampilkan info" }));
    expect(screen.getByRole("link", { name: /@astra\.versa/ })).toHaveAttribute("href", "https://www.instagram.com/astraversa_?utm_source=ig_web_button_share_sheet&evlk=ZDNlZDc0MzIxNw==");
    expect(screen.getByRole("link", { name: /GitHub/ })).toHaveAttribute("href", "https://github.com/astraversa");
    expect(screen.getByRole("link", { name: /info@astraversa\.id/ })).toHaveAttribute("href", "mailto:info@astraversa.id");
    expect(screen.getByText(/Lab I-WILL, Institut Teknologi Nasional \(Itenas\), Bandung, Jawa Barat, Indonesia/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sembunyikan info" }));
    expect(screen.queryByRole("link", { name: /@astra\.versa/ })).not.toBeInTheDocument();
  });

  it("mengganti seluruh teks landing ke Bahasa Inggris", async () => {
    const user = userEvent.setup();
    renderLanding();

    await user.click(screen.getByRole("button", { name: "EN" }));

    expect(screen.getByTestId("lp3d-title")).toHaveTextContent("Integrated Aerial Reforestation Ecosystem");
    expect(
      screen.getByRole("img", { name: "Static illustration of the reforestation field digital twin with a drone" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Battery")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Team" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Assets" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Dashboard" })).toHaveAttribute("href", "/dashboard");
  });
});
