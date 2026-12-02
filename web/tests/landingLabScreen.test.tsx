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
        copy={id.scene.lab}
      />,
    );

    expect(screen.getByTestId("lp3d-lab-screen")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Laboratorium" })).toBeInTheDocument();
    expect(screen.getByTestId("lab-fallback")).toHaveTextContent("Laboratorium");
    expect(screen.queryByTestId("lab-detail")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /tutup laboratorium/i })).not.toBeInTheDocument();
  });

  it("memiliki enam teknisi dengan tugas terstruktur", () => {
    expect(WORKSHOP_TEAM).toHaveLength(6);
    for (const member of WORKSHOP_TEAM) {
      expect(member.id).toBeTruthy();
      expect(member.division).toBeTruthy();
      expect(member.workstation).toBeTruthy();
      expect(member.activeTaskSummary).toBeTruthy();
      expect(member.hardwareHandled.length).toBeGreaterThan(0);
      expect(member.tasks.length).toBeGreaterThanOrEqual(3);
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
    } as const;

    for (const member of WORKSHOP_TEAM) {
      expect(member.station).toBe(stationByActivity[member.activity]);
    }

    expect(WORKSHOP_TEAM.filter((member) => member.station === "assembly")).toHaveLength(2);
    expect(WORKSHOP_TEAM.filter((member) => member.station === "developer")).toHaveLength(2);
    expect(new Set(WORKSHOP_TEAM.map((member) => member.position.join(","))).size).toBe(6);
  });

  it("menampilkan detail teknisi dan menutup lewat tombol", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const member = WORKSHOP_TEAM[0];

    render(<TechnicianDetailPanel member={member} copy={id.scene.lab.detail} onClose={onClose} />);

    expect(screen.getByTestId("lab-detail")).toHaveTextContent(member.name);
    expect(screen.getByTestId("lab-detail")).toHaveTextContent(member.workstation);
    expect(screen.getAllByRole("progressbar")).toHaveLength(member.tasks.length);

    await user.click(screen.getAllByRole("button", { name: id.scene.lab.detail.close })[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

