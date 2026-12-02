import { Link } from "react-router-dom";
import { COMMAND_MODES } from "../../../data/radialMenu";
import type { CommandMode } from "../../../data/radialMenu";
import type { LandingDictionary, LandingLanguage } from "../../../i18n/types";
import type { WorkerData } from "../scene/shared/workersData";
import { Icon } from "./icons";
import { LanguageSwitch } from "./LanguageSwitch";

type CommandHudProps = {
  activeMode: CommandMode;
  workers: WorkerData[];
  selectedWorker: WorkerData | null;
  copy: LandingDictionary["scene"];
  language: LandingLanguage;
  languageLabel: string;
  onLanguageChange: (language: LandingLanguage) => void;
  onClearWorker: () => void;
};

export function CommandHud({
  activeMode,
  workers,
  selectedWorker,
  copy,
  language,
  languageLabel,
  onLanguageChange,
  onClearWorker,
}: CommandHudProps) {
  const activeIndex = Math.max(
    0,
    COMMAND_MODES.findIndex((item) => item.id === activeMode),
  );
  const active = copy.modes[activeIndex] ?? copy.modes[0];
  const legendClasses = ["legend-green", "legend-orange", "legend-cyan"];

  return (
    <>
      <div className="lp3d-topbar">
        <div className="lp3d-brand-card" data-testid="lp3d-brand">
          <img src="/logo.png" alt="" width={30} height={30} />
          <span>
            <b>{copy.brand.name}</b>
            <small>{copy.brand.tagline}</small>
          </span>
        </div>
        <div className="lp3d-topbar-actions">
          <LanguageSwitch
            language={language}
            label={languageLabel}
            onChange={onLanguageChange}
          />
        </div>
      </div>

      <section className="lp3d-hero" aria-live="polite">
        <span className="lp3d-eyebrow">{active.eyebrow}</span>
        <h1 data-testid="lp3d-title">{active.title}</h1>
        <p>{active.description}</p>
        <div className="lp3d-hero-tags">
          {copy.projectTags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      </section>

      <div className="lp3d-bottom-dock">
        {activeMode === "assets" && (
          <section className="lp3d-mode-panel" aria-label={copy.assets.label}>
            <div className="lp3d-panel-head">
              <span>{copy.assets.label}</span>
              <b>
                {workers.length} {copy.assets.detectedSuffix}
              </b>
            </div>
            <ul className="lp3d-asset-list">
              {workers.slice(0, 4).map((worker) => (
                <li key={worker.id}>
                  <i />
                  <span>
                    <b>{worker.name}</b>
                    <small>{worker.task}</small>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {activeMode === "control" && (
          <section className="lp3d-mode-panel" aria-label={copy.control.label}>
            <div className="lp3d-panel-head">
              <span>{copy.control.label}</span>
              <b>{copy.control.mode}</b>
            </div>
            <p className="lp3d-panel-note">{copy.control.note}</p>
          </section>
        )}

        {activeMode === "legend" && (
          <section className="lp3d-mode-panel" aria-label={copy.legend.label}>
            <div className="lp3d-panel-head">
              <span>{copy.legend.label}</span>
              <b>{copy.legend.key}</b>
            </div>
            <ul className="lp3d-legend-list">
              {copy.legend.items.map((item, index) => (
                <li key={item.title}>
                  <i className={legendClasses[index]} />
                  <span>
                    <b>{item.title}</b>
                    <small>{item.description}</small>
                  </span>
                </li>
              ))}
            </ul>
            <p className="lp3d-panel-note">{copy.contactEmail}</p>
          </section>
        )}

        <Link className="lp3d-dashboard" to="/dashboard" aria-label={copy.dashboard.label}>
          {copy.dashboard.label}
        </Link>
      </div>

      {selectedWorker && (
        <aside className="lp3d-worker-card" role="status">
          <button type="button" aria-label={copy.worker.closeLabel} onClick={onClearWorker}>
            <Icon name="close" size={14} />
          </button>
          <small>{copy.worker.selectedLabel}</small>
          <h2>{selectedWorker.name}</h2>
          <p className="lp3d-worker-role">{selectedWorker.role}</p>
          <p>{selectedWorker.description}</p>
        </aside>
      )}
    </>
  );
}

