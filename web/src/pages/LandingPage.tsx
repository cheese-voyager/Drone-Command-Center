import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import type { CommandMode } from "../data/radialMenu";
import { cameraTargetForWorld, useLandingCamera } from "../hooks/useLandingCamera";
import { useLandingI18n } from "../i18n/useLandingI18n";
import { useWebGLSupport } from "../hooks/useWebGLSupport";
import { CommandHud } from "./landing/hud/CommandHud";
import { LandingLabScreen } from "./landing/LandingLabScreen";
import { LandingContactScreen } from "./landing/LandingContactScreen";
import { LayerSidebar } from "./landing/hud/LayerSidebar";
import { CanvasErrorBoundary } from "./landing/scene/core/CanvasErrorBoundary";
import { Scene, type LandingWorld, type TransitionPhase } from "./landing/scene/Scene";
import { SceneFallback } from "./landing/scene/core/SceneFallback";
import { WORKERS } from "./landing/scene/shared/workersData";
import type { WorkerData } from "./landing/scene/shared/workersData";
import { LANDING_THEMES, type LandingTheme } from "./landing/scene/theme";
import "./landing/landing.css";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const WORLD_MODES: LandingWorld[] = ["overview", "mission"];

export function LandingPage() {
  const { language, setLanguage, t } = useLandingI18n();
  const copy = t.scene;
  const cameraApi = useLandingCamera();
  const webglSupported = useWebGLSupport();
  const [canvasFailed, setCanvasFailed] = useState(false);
  const canRender3d = webglSupported && !canvasFailed;
  const activeModeRef = useRef<CommandMode>("overview");
  const [activeMode, setActiveMode] = useState<CommandMode>("overview");
  const [activeWorld, setActiveWorld] = useState<LandingWorld>("overview");
  const [theme, setTheme] = useState<LandingTheme>("day");
  const [transitionPhase, setTransitionPhase] = useState<TransitionPhase>("idle");
  const [transitionFrom, setTransitionFrom] = useState<LandingWorld>("overview");
  const [transitionTo, setTransitionTo] = useState<LandingWorld>("overview");
  const [transitionFromLab, setTransitionFromLab] = useState(false);
  const transitionProgress = useRef(0);
  const cameraTarget = useRef<readonly [number, number]>(cameraTargetForWorld("overview"));
  const [selectedWorker, setSelectedWorker] = useState<WorkerData | null>(null);
  const [hoveredWorkerId, setHoveredWorkerId] = useState<string | null>(null);
  const [visible, setVisible] = useState(() => typeof document === "undefined" || document.visibilityState !== "hidden");
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.(REDUCED_MOTION_QUERY).matches === true,
  );
  const [introVisible, setIntroVisible] = useState(!reducedMotion);
  const introActiveRef = useRef(false);

  const workers = useMemo(
    () =>
      WORKERS.map((worker) => ({
        ...worker,
        ...(copy.workers[worker.id as keyof typeof copy.workers] ?? copy.workers.perakit),
      })),
    [copy],
  );

  const themeClass = theme;
  const stagePreset = LANDING_THEMES[themeClass];

  useEffect(() => {
    const previousTitle = document.title;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previousDescription = meta?.content;
    document.title = t.meta.title;
    meta?.setAttribute("content", t.meta.description);
    return () => {
      document.title = previousTitle;
      if (meta && previousDescription) meta.content = previousDescription;
    };
  }, [t.meta.description, t.meta.title]);

  const finishIntro = useCallback(() => {
    if (!introActiveRef.current) return;
    introActiveRef.current = false;
    setIntroVisible(false);
  }, []);

  const applyMode = useCallback((mode: CommandMode) => {
    activeModeRef.current = mode;
    setActiveMode(mode);
  }, []);

  useEffect(() => {
    const onVisibility = () => setVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const query = window.matchMedia?.(REDUCED_MOTION_QUERY);
    if (!query) return;
    const onChange = () => setReducedMotion(query.matches);
    query.addEventListener?.("change", onChange);
    return () => query.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    if (!canRender3d || reducedMotion) {
      introActiveRef.current = false;
      setIntroVisible(false);
      return;
    }
    introActiveRef.current = true;
    const timer = window.setTimeout(finishIntro, 2400);
    return () => {
      window.clearTimeout(timer);
      introActiveRef.current = false;
    };
  }, [canRender3d, finishIntro, reducedMotion]);

  const startWorldTransition = useCallback(
    (target: LandingWorld, options?: { fromLab?: boolean }) => {
      const fromLab = options?.fromLab ?? false;
      if (!fromLab && target === activeWorld && transitionPhase === "idle") return;
      if (transitionPhase !== "idle") return;
      setTransitionFrom(activeWorld);
      setTransitionTo(target);
      setTransitionFromLab(fromLab);
      transitionProgress.current = 0;
      if (reducedMotion) {
        setActiveWorld(target);
        cameraTarget.current = cameraTargetForWorld(target);
        setTransitionPhase("idle");
        setTransitionFromLab(false);
        return;
      }
      setTransitionPhase("flying");
    },
    [activeWorld, reducedMotion, transitionPhase],
  );

  const onTransitionMid = useCallback(() => {
    setActiveWorld((current) => (current === transitionTo ? current : transitionTo));
    cameraTarget.current = cameraTargetForWorld(transitionTo);
  }, [transitionTo]);

  const onTransitionEnd = useCallback(() => {
    setTransitionPhase("idle");
    setTransitionFromLab(false);
    transitionProgress.current = 0;
  }, []);

  const handleModeSelect = useCallback(
    (mode: CommandMode) => {
      finishIntro();
      if (transitionPhase !== "idle") return;
      const fromLab = activeModeRef.current === "assets";
      if (WORLD_MODES.includes(mode as LandingWorld)) {
        const world = mode as LandingWorld;
        applyMode(world);
        startWorldTransition(world, { fromLab });
        return;
      }
      applyMode(mode);
    },
    [applyMode, finishIntro, startWorldTransition, transitionPhase],
  );

  useEffect(() => {
    if (activeMode !== "assets" && activeMode !== "contact") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [activeMode]);

  const handleWorkerHover = useCallback((id: string | null) => setHoveredWorkerId(id), []);
  const handleWorkerSelect = useCallback((worker: WorkerData) => setSelectedWorker(worker), []);
  const clearWorker = useCallback(() => setSelectedWorker(null), []);

  return (
    <div className={`lp3d lp3d--${activeMode} lp3d--${themeClass}${introVisible ? " lp3d--intro" : " lp3d--ready"}`}>
      <div
        className="lp3d-stage"
        data-testid="lp3d-stage"
        role="region"
        aria-label={t.foundation.sceneLabel}
        style={{ background: stagePreset.stageGradient }}
      >
        {canRender3d ? (
          <CanvasErrorBoundary
            fallback={<SceneFallback label={copy.fallbackAlt} />}
            onError={() => {
              setCanvasFailed(true);
              setIntroVisible(false);
            }}
          >
            <Canvas
              shadows
              dpr={[1, 2]}
              frameloop={visible && activeMode !== "assets" && activeMode !== "contact" ? "always" : "never"}
              orthographic
              camera={{ position: [18, 16, 18], zoom: 34, near: 0.1, far: 200 }}
              gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
            >
              <Scene
                activeWorld={activeWorld}
                transitionPhase={transitionPhase}
                transitionFrom={transitionFrom}
                transitionTo={transitionTo}
                transitionProgress={transitionProgress}
                transitionFromLab={transitionFromLab}
                onTransitionMid={onTransitionMid}
                onTransitionEnd={onTransitionEnd}
                paused={reducedMotion || !visible || activeMode === "assets" || activeMode === "contact"}
                reducedMotion={reducedMotion}
                theme={themeClass}
                cameraDesired={cameraApi.desired}
                workers={workers}
                selectedWorkerId={selectedWorker?.id ?? null}
                hoveredWorkerId={hoveredWorkerId}
                callTarget={null}
                onWorkerHover={handleWorkerHover}
                onWorkerSelect={handleWorkerSelect}
              />
            </Canvas>
          </CanvasErrorBoundary>
        ) : (
          <SceneFallback label={copy.fallbackAlt} />
        )}
        {canRender3d && <div className="lp3d-atmosphere" aria-hidden="true" />}
      </div>

      {introVisible && (
        <div className="lp3d-intro" role="status" aria-label={copy.intro.label}>
          <div className="lp3d-intro-card">
            <span className="lp3d-intro-mark">
              {copy.brand.tagline} Â· {copy.brand.name.toUpperCase()}
            </span>
            <strong className="lp3d-intro-title">{copy.intro.title}</strong>
            <span className="lp3d-intro-line" />
            <button type="button" className="lp3d-intro-skip" onClick={finishIntro}>
              {copy.intro.skip}
            </button>
          </div>
        </div>
      )}

      <div className="lp3d-hud">
        <CommandHud
          activeMode={activeMode}
          workers={workers}
          selectedWorker={selectedWorker}
          copy={copy}
          language={language}
          languageLabel={t.foundation.languageLabel}
          theme={theme}
          onLanguageChange={setLanguage}
          onThemeChange={setTheme}
          onClearWorker={clearWorker}
        />
        <LayerSidebar
          activeMode={activeMode}
          modes={copy.modes}
          label={copy.sidebar.label}
          openLabel={copy.sidebar.open}
          closeLabel={copy.sidebar.close}
          onSelect={handleModeSelect}
        />
      </div>

      {activeMode === "assets" && (
        <LandingLabScreen
          canRender3d={canRender3d}
          paused={!visible}
          reducedMotion={reducedMotion}
          theme={themeClass}
          copy={copy.lab}
        />
      )}

      {activeMode === "contact" && (
        <LandingContactScreen
          canRender3d={canRender3d}
          paused={!visible}
          reducedMotion={reducedMotion}
          theme={themeClass}
          copy={copy.contact}
        />
      )}
    </div>
  );
}


