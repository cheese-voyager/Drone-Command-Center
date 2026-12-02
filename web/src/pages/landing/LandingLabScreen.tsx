import { useCallback, useEffect, useState } from "react";
import type { WorkshopMember } from "../../data/workshopTeam";
import type { LandingDictionary } from "../../i18n/types";
import { CanvasErrorBoundary } from "./scene/core/CanvasErrorBoundary";
import { LabScene } from "../detail/lab/LabScene";
import { TechnicianDetailPanel } from "../detail/lab/TechnicianDetailPanel";
import "../detail/lab/lab.css";

type LandingLabScreenProps = {
  canRender3d: boolean;
  paused: boolean;
  reducedMotion: boolean;
  copy: LandingDictionary["scene"]["lab"];
};

export function LandingLabScreen({ canRender3d, paused, reducedMotion, copy }: LandingLabScreenProps) {
  const [selected, setSelected] = useState<WorkshopMember | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [canvasFailed, setCanvasFailed] = useState(false);

  const closeDetail = useCallback(() => setSelected(null), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && selected) setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  return (
    <section
      className="lp3d-lab-screen"
      aria-label={copy.label}
      data-testid="lp3d-lab-screen"
    >
      {canRender3d && !canvasFailed ? (
        <CanvasErrorBoundary
          fallback={<div className="lab-fallback">{copy.label}</div>}
          onError={() => setCanvasFailed(true)}
        >
          <LabScene
            selected={selected}
            hoveredId={hoveredId}
            paused={paused}
            reducedMotion={reducedMotion}
            hint={copy.hoverHint}
            onHover={setHoveredId}
            onSelect={setSelected}
          />
        </CanvasErrorBoundary>
      ) : (
        <div className="lab-fallback" data-testid="lab-fallback">{copy.label}</div>
      )}

      {selected && (
        <TechnicianDetailPanel member={selected} copy={copy.detail} onClose={closeDetail} />
      )}
    </section>
  );
}



