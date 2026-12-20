import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WORKSHOP_TEAM } from "../src/data/workshopTeam";
import { id } from "../src/i18n/id";
import { LandingLabScreen } from "../src/pages/landing/LandingLabScreen";
import { TechnicianDetailPanel } from "../src/pages/detail/lab/TechnicianDetailPanel";

describe("landing lab screen", () => {
  it("menampilkan laboratorium full screen di landing page", () => {
    render(
      <LandingLabScreen
        canRender3d={false}
        paused={false}
        reducedMotion={false}
        theme="day"
        copy={id.scene.lab}
      />,
    );

    expect(screen.getByTestId("lp3d-lab-screen")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Laboratorium" })).toBeInTheDocument();
    expect(screen.getByTestId("lab-fallback")).toHaveTextContent("Laboratorium");
    expect(screen.queryByTestId("lab-detail")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /tutup laboratorium/i })).not.toBeInTheDocument();
  });

  it("memiliki sepuluh teknisi dengan tugas terstruktur", () => {
    expect(WORKSHOP_TEAM).toHaveLength(10);
    for (const member of WORKSHOP_TEAM) {
      expect(member.id).toBeTruthy();
      expect(member.division).toBeTruthy();
      expect(member.workstation).toBeTruthy();
      expect(member.activeTaskSummary).toBeTruthy();
      expect(member.hardwareHandled.length).toBeGreaterThan(0);
      expect(member.tasks.length).toBeGreaterThanOrEqual(3);
      expect(member.isOnline).toBe(true);
      expect(member.onSiteRole?.length).toBeGreaterThan(0);
      expect(member.contribution).toBeTruthy();
      expect(member.quote).toBeTruthy();
      expect(member.quoteBy).toBeTruthy();
      expect(member.skills?.length).toBeGreaterThan(0);
      for (const skill of member.skills ?? []) {
        expect(skill.label).toBeTruthy();
        expect(skill.icon).toBeTruthy();
      }
      for (const task of member.tasks) {
        expect(["completed", "in-progress", "upcoming"]).toContain(task.status);
        expect(task.progress).toBeGreaterThanOrEqual(0);
        expect(task.progress).toBeLessThanOrEqual(100);
      }
    }
  });

  it("menempatkan teknisi pada stasiun dan aktivitas yang konsisten", () => {
    const stationByActivity = {
      "assembly-lead": "assembly",
      "assembly-fetch": "assembly",
      "design-print": "fabrication",
      "monitor-dev": "developer",
      diagnose: "diagnostic",
      "research-board": "diagnostic",
      documentation: "documentation",
    } as const;

    for (const member of WORKSHOP_TEAM) {
      expect(member.station).toBe(stationByActivity[member.activity]);
    }

    expect(WORKSHOP_TEAM.filter((member) => member.station === "assembly")).toHaveLength(2);
    expect(WORKSHOP_TEAM.filter((member) => member.station === "fabrication")).toHaveLength(1);
    expect(WORKSHOP_TEAM.filter((member) => member.station === "diagnostic")).toHaveLength(1);
    expect(WORKSHOP_TEAM.filter((member) => member.station === "developer")).toHaveLength(4);
    expect(WORKSHOP_TEAM.filter((member) => member.station === "documentation")).toHaveLength(2);
    expect(WORKSHOP_TEAM.find((member) => member.id === "daniel")?.classCode).toBe("AA");
    expect(new Set(WORKSHOP_TEAM.map((member) => member.position.join(","))).size).toBe(10);
  });

  it("menampilkan detail teknisi dark command center dan menutup lewat tombol", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const member = WORKSHOP_TEAM.find((item) => item.id === "zakhwa") ?? WORKSHOP_TEAM[0];

    render(<TechnicianDetailPanel member={member} copy={id.scene.lab.detail} onClose={onClose} />);

    expect(screen.getByRole("dialog", { name: "TEAM MEMBER DETAILS" })).toBeInTheDocument();
    expect(screen.getByTestId("lab-detail")).toHaveTextContent(member.name);
    expect(screen.getByText(/NRP\./)).toBeInTheDocument();
    expect(screen.getByText(/Cohort/)).toBeInTheDocument();
    expect(screen.getByText("ON-SITE ROLE")).toBeInTheDocument();
    expect(screen.getByText("SKILLS")).toBeInTheDocument();
    expect(screen.getByText("ONLINE")).toBeInTheDocument();
    expect(screen.queryByText(member.bio)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Instagram" })).toHaveAttribute("href");
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.queryByText("Daftar Tugas")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /kembali/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: id.scene.lab.detail.close }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

