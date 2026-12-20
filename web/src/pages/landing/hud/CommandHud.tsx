import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { COMMAND_MODES } from "../../../data/radialMenu";
import type { CommandMode } from "../../../data/radialMenu";
import { CONTACT_CONTENT } from "../../../data/contactContent";
import type { LandingDictionary, LandingLanguage } from "../../../i18n/types";
import type { LandingTheme } from "../scene/theme";
import type { WorkerData } from "../scene/shared/workersData";
import { Icon, type IconName } from "./icons";
import { LanguageSwitch } from "./LanguageSwitch";

type CommandHudProps = {
  activeMode: CommandMode;
  workers: WorkerData[];
  selectedWorker: WorkerData | null;
  copy: LandingDictionary["scene"];
  language: LandingLanguage;
  languageLabel: string;
  theme: LandingTheme;
  onLanguageChange: (language: LandingLanguage) => void;
  onThemeChange: (theme: LandingTheme) => void;
  onClearWorker: () => void;
};

const THEME_OPTIONS: { id: LandingTheme; icon: IconName; labelKey: "themeDay" | "themeSunset" | "themeNight" }[] = [
  { id: "day", icon: "day", labelKey: "themeDay" },
  { id: "sunset", icon: "sunset", labelKey: "themeSunset" },
  { id: "night", icon: "night", labelKey: "themeNight" },
];

export function CommandHud({
  activeMode,
  workers,
  selectedWorker,
  copy,
  language,
  languageLabel,
  theme,
  onLanguageChange,
  onThemeChange,
  onClearWorker,
}: CommandHudProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [assetListOpen, setAssetListOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement | null>(null);

  const activeIndex = Math.max(0, COMMAND_MODES.findIndex((item) => item.id === activeMode));
  const active = copy.modes[activeIndex] ?? copy.modes[0];

  useEffect(() => {
    if (!themeMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!themeMenuRef.current?.contains(event.target as Node)) setThemeMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setThemeMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [themeMenuOpen]);

  return (
    <>
      <div className="lp3d-topbar">
        <div className="lp3d-brand-card" data-testid="lp3d-brand">
          <img src="/logo.png" alt="" width={30} height={30} />
          <span>
            <b>{copy.brand.name}</b>
            {copy.brand.tagline ? <small>{copy.brand.tagline}</small> : null}
          </span>
        </div>
        <div className="lp3d-topbar-actions">
          <div className="lp3d-theme-menu" ref={themeMenuRef}>
            <button
              type="button"
              className="lp3d-theme-trigger"
              aria-label={copy.hud.themeLabel}
              aria-haspopup="menu"
              aria-expanded={themeMenuOpen}
              onClick={() => setThemeMenuOpen((open) => !open)}
            >
              <Icon name={THEME_OPTIONS.find((item) => item.id === theme)?.icon ?? "day"} size={16} />
            </button>
            {themeMenuOpen && (
              <div className="lp3d-theme-popover" role="menu" aria-label={copy.hud.themeLabel}>
                {THEME_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={theme === option.id}
                    className={theme === option.id ? "active" : ""}
                    onClick={() => {
                      onThemeChange(option.id);
                      setThemeMenuOpen(false);
                    }}
                  >
                    <Icon name={option.icon} size={15} />
                    <span>{copy.hud[option.labelKey]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <LanguageSwitch language={language} label={languageLabel} onChange={onLanguageChange} />
        </div>
      </div>

      {activeMode !== "contact" && (
        <section className="lp3d-hero" aria-live="polite">
          <span className="lp3d-eyebrow">{active.eyebrow}</span>
          <h1 data-testid="lp3d-title">{active.title}</h1>
          <p className={infoOpen ? "lp3d-hero-desc" : "lp3d-hero-desc is-clamped"}>{active.description}</p>
          <button type="button" className="lp3d-panel-toggle lp3d-hero-more" onClick={() => setInfoOpen((open) => !open)}>
            {infoOpen ? copy.hud.hideInfo : copy.hud.showInfo}
          </button>
          {infoOpen && (
            <div className="lp3d-hero-tags">
              {copy.projectTags.map((tag) => <span key={tag}>{tag}</span>)}
            </div>
          )}
        </section>
      )}

      {activeMode === "contact" && (
        <section className="lp3d-mode-panel lp3d-contact-panel lp3d-contact-panel--top" aria-label={copy.contact.label}>
          <header className="lp3d-panel-head"><span>{copy.contact.eyebrow}</span></header>
          <a className="lp3d-contact-wa" href={CONTACT_CONTENT.whatsappUrl} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={18} />
            <span>{copy.contact.ctaWhatsapp}</span>
          </a>
          {infoOpen && (
            <>
              <div className="lp3d-contact-grid">
                <a className="lp3d-contact-card" href={CONTACT_CONTENT.instagramUrl} target="_blank" rel="noreferrer">
                  <span className="lp3d-contact-card-icon"><Icon name="instagram" size={18} /></span>
                  <span className="lp3d-contact-card-label">{copy.contact.links.instagram}</span>
                </a>
                <a className="lp3d-contact-card" href={CONTACT_CONTENT.websiteUrl} target="_blank" rel="noreferrer">
                  <span className="lp3d-contact-card-icon"><Icon name="globe" size={18} /></span>
                  <span className="lp3d-contact-card-label">{copy.contact.links.website}</span>
                </a>
                <a className="lp3d-contact-card" href={CONTACT_CONTENT.githubUrl} target="_blank" rel="noreferrer">
                  <span className="lp3d-contact-card-icon"><Icon name="github" size={18} /></span>
                  <span className="lp3d-contact-card-label">{copy.contact.links.github}</span>
                </a>
                <a className="lp3d-contact-card" href={`mailto:${CONTACT_CONTENT.email}`}>
                  <span className="lp3d-contact-card-icon"><Icon name="mail" size={18} /></span>
                  <span className="lp3d-contact-card-label">{copy.contact.links.email}</span>
                </a>
              </div>
              <div className="lp3d-contact-location">
                <span className="lp3d-contact-location-icon"><Icon name="mapPin" size={16} /></span>
                <p className="lp3d-contact-address">{copy.contact.address}</p>
              </div>
            </>
          )}
          <button type="button" className="lp3d-panel-toggle lp3d-contact-toggle" onClick={() => setInfoOpen((open) => !open)}>
            {infoOpen ? copy.hud.hideInfo : copy.hud.showInfo}
          </button>
        </section>
      )}

      <div className="lp3d-bottom-dock">
        {activeMode === "assets" && (
          <section className="lp3d-mode-panel" aria-label={copy.assets.label}>
            <div className="lp3d-panel-head">
              <span>{copy.assets.label}</span>
              <b>{workers.length} {copy.assets.detectedSuffix}</b>
            </div>
            {selectedWorker && (
              <div className="lp3d-asset-selected">
                <i />
                <span><b>{selectedWorker.name}</b><small>{selectedWorker.task}</small></span>
              </div>
            )}
            <button type="button" className="lp3d-panel-toggle" aria-expanded={assetListOpen} onClick={() => setAssetListOpen((open) => !open)}>
              {assetListOpen ? copy.hud.hideList : copy.hud.showList}
            </button>
            {assetListOpen && (
              <ul className="lp3d-asset-list">
                {workers.map((worker) => (
                  <li key={worker.id}><i /><span><b>{worker.name}</b><small>{worker.task}</small></span></li>
                ))}
              </ul>
            )}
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
