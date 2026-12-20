import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { EmergencyStopButton } from "../thruster/EmergencyStopButton";
import { useSettingsStore } from "../../store/settingsStore";
import logo from "../../assets/icons/Logo.png";
import { NAV_ITEMS } from "./navigation";
import { ArmChip, LinkStatus } from "./LinkStatus";
import { ShellIcon } from "./shellIcons";

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <time className="av-clock av-num" dateTime={now.toISOString()} aria-label="Waktu lokal">
      {now.toLocaleTimeString("id-ID", { hour12: false })}
    </time>
  );
}

function ThemeButton({ withLabel = false }: { withLabel?: boolean }) {
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const next = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? "Ganti ke tema gelap" : "Ganti ke tema terang";
  return (
    <button type="button" className="av-btn av-btn--ghost av-iconbtn" onClick={() => setTheme(next)} aria-label={withLabel ? undefined : label} title={label}>
      <ShellIcon name={theme === "dark" ? "sun" : "moon"} />
      {withLabel ? <span>{label}</span> : null}
    </button>
  );
}

function LandingLink({ withLabel = false, onNavigate }: { withLabel?: boolean; onNavigate?: () => void }) {
  return (
    <Link to="/home" className="av-btn av-btn--ghost av-iconbtn" aria-label={withLabel ? undefined : "Keluar ke landing page"} title="Keluar ke landing page" onClick={onNavigate}>
      <ShellIcon name="landing" />
      {withLabel ? <span>Keluar ke landing page</span> : null}
    </Link>
  );
}

function MainNav() {
  return (
    <nav className="av-mainnav" aria-label="Navigasi utama">
      <ul>
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} className="av-mainnav__link">
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Drawer navigasi untuk layar kecil. Stop darurat dan status tetap di header, bukan di sini. */
function MobileMenu() {
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname, search]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <>
      <button ref={buttonRef} type="button" className="av-btn av-btn--ghost av-iconbtn av-menubtn" aria-expanded={open} aria-controls="av-drawer" aria-label="Buka menu navigasi" onClick={() => setOpen(true)}>
        <ShellIcon name="menu" />
      </button>
      {open ? <div className="av-drawer__backdrop" onClick={close} aria-hidden /> : null}
      <div id="av-drawer" className="av-drawer" role="dialog" aria-modal="true" aria-label="Menu navigasi" hidden={!open}>
        <div className="av-drawer__head">
          <span className="av-label">Navigasi</span>
          <button ref={closeRef} type="button" className="av-btn av-btn--ghost av-iconbtn" aria-label="Tutup menu" onClick={close}>
            <ShellIcon name="close" />
          </button>
        </div>
        <nav aria-label="Navigasi utama (seluler)" className="av-drawer__nav">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className="av-drawer__link">
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="av-drawer__foot">
          <ThemeButton withLabel />
          <LandingLink withLabel onNavigate={() => setOpen(false)} />
        </div>
      </div>
    </>
  );
}

export function AppHeader() {
  return (
    <header className="av-header">
      <Link to="/dashboard" className="av-brand" aria-label="Astra Versa, ke Overview">
        <img src={logo} alt="" width={28} height={28} />
        <span className="av-brand__name">Astra Versa</span>
      </Link>
      <MainNav />
      <div className="av-header__status">
        <Clock />
        <LinkStatus />
      </div>
      <div className="av-header__arm">
        <ArmChip />
      </div>
      <div className="av-header__safety">
        <EmergencyStopButton />
      </div>
      <div className="av-header__utility">
        <ThemeButton />
        <LandingLink />
        <MobileMenu />
      </div>
    </header>
  );
}
