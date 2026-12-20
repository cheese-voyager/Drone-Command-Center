import { Suspense, lazy, useState } from "react";
import type { LandingDictionary } from "../../i18n/types";
import { CanvasErrorBoundary } from "./scene/core/CanvasErrorBoundary";
import { SceneFallback } from "./scene/core/SceneFallback";
import type { LandingTheme } from "./scene/theme";

const LazyContactScene = lazy(() =>
  import("../detail/contact/ContactScene").then((module) => ({ default: module.ContactScene })),
);

type LandingContactScreenProps = {
  canRender3d: boolean;
  paused: boolean;
  reducedMotion: boolean;
  theme: LandingTheme;
  copy: LandingDictionary["scene"]["contact"];
};

export function LandingContactScreen({
  canRender3d,
  paused,
  reducedMotion,
  theme,
  copy,
}: LandingContactScreenProps) {
  const [canvasFailed, setCanvasFailed] = useState(false);
  const fallbackLabel = copy.label;

  return (
    <div
      className={`lp3d-contact-screen lp3d-contact-screen--${theme}`}
      data-testid="lp3d-contact-screen"
      role="region"
      aria-label={copy.label}
      style={{ position: "fixed", inset: 0, zIndex: 5 }}
    >
      <div className="lp3d-contact-screen-stage">
        {canRender3d && !canvasFailed ? (
          <CanvasErrorBoundary fallback={<SceneFallback label={fallbackLabel} />} onError={() => setCanvasFailed(true)}>
            <Suspense fallback={<SceneFallback label={fallbackLabel} />}>
              <LazyContactScene paused={paused} reducedMotion={reducedMotion} theme={theme} label={fallbackLabel} />
            </Suspense>
          </CanvasErrorBoundary>
        ) : (
          <SceneFallback label={fallbackLabel} />
        )}
      </div>
    </div>
  );
}
