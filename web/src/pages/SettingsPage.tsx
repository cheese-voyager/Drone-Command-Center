import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { useLinkSnapshot } from "../components/layout/LinkStatus";
import { linkRows } from "../components/layout/linkHealth";
import { useBackendUrl } from "../hooks/useBackendUrl";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";
import { isValidCoord } from "../utils/geo";
import { OVERVIEW_WIDGETS } from "./overview/widgets";
import "../styles/pages/settings.css";

function urlError(value: string): string {
  if (value.trim() === "") return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? "" : "Gunakan alamat http:// atau https://.";
  } catch {
    return "Alamat belum valid. Contoh: http://192.168.4.1:8000";
  }
}

/**
 * Pengaturan tersimpan otomatis di browser ini (settingsStore, persist). Password MQTT
 * tidak ikut disimpan. Koneksi dibuat saat aplikasi dimuat, jadi perubahan alamat dan
 * kredensial berlaku setelah halaman dimuat ulang.
 */
export function SettingsPage() {
  const { apiUrl, username, password, brokerHost, setApiUrl, setUsername, setPassword, setBrokerHost } = useBackendUrl();
  const rawApiUrl = useSettingsStore((state) => state.apiUrl);
  const client = useDroneStore((state) => state.client);
  const snapshot = useLinkSnapshot();
  const rows = linkRows(snapshot, Date.now());
  const weatherUseManual = useSettingsStore((state) => state.weatherUseManual);
  const weatherLat = useSettingsStore((state) => state.weatherLat);
  const weatherLon = useSettingsStore((state) => state.weatherLon);
  const setWeatherUseManual = useSettingsStore((state) => state.setWeatherUseManual);
  const setWeatherLat = useSettingsStore((state) => state.setWeatherLat);
  const setWeatherLon = useSettingsStore((state) => state.setWeatherLon);
  const theme = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);

  const overviewHidden = useSettingsStore((state) => state.overviewHidden);
  const setOverviewWidget = useSettingsStore((state) => state.setOverviewWidget);
  const setOverviewHidden = useSettingsStore((state) => state.setOverviewHidden);
  const shownCount = OVERVIEW_WIDGETS.filter((w) => !overviewHidden.includes(w.id)).length;
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash]);

  const manualLat = Number(weatherLat);
  const manualLon = Number(weatherLon);
  const manualFilled = weatherLat.trim() !== "" && weatherLon.trim() !== "";
  const manualValid = manualFilled && Number.isFinite(manualLat) && Number.isFinite(manualLon) && isValidCoord(manualLat, manualLon);
  const manualError = weatherUseManual && !manualValid ? "Isi latitude (-90..90) dan longitude (-180..180) yang valid." : "";
  const apiError = urlError(rawApiUrl);

  return (
    <div className="cfg">
      <header className="cfg-head">
        <p className="av-label">Sistem</p>
        <h1 className="av-heading">Pengaturan</h1>
        <p className="av-caption">Perubahan tersimpan otomatis di browser ini. Password MQTT tidak disimpan.</p>
      </header>

      <section className="cfg-group" aria-labelledby="cfg-backend">
        <div className="cfg-group__intro">
          <h2 id="cfg-backend" className="av-title">
            Koneksi backend
          </h2>
          <p className="av-caption">Alamat FastAPI di Raspberry Pi. Dipakai untuk REST, kamera, dan untuk menemukan broker MQTT lewat GET /mqtt.</p>
        </div>
        <div className="cfg-group__fields">
          <div className="av-field">
            <label className="av-field__label" htmlFor="setting-api">
              Alamat API
            </label>
            <input id="setting-api" className="av-input" inputMode="url" value={rawApiUrl} placeholder="http://localhost:8000" onChange={(e) => setApiUrl(e.target.value)} aria-invalid={apiError ? true : undefined} aria-describedby="setting-api-help" />
            <span id="setting-api-help" className={apiError ? "av-field__error" : "av-field__hint"}>
              {apiError || `Kosong berarti memakai ${apiUrl}.`}
            </span>
          </div>
          <dl className="cfg-status">
            {rows
              .filter((row) => row.key === "backend" || row.key === "telemetry")
              .map((row) => (
                <div key={row.key}>
                  <dt>{row.label}</dt>
                  <dd>
                    <StatusIndicator tone={row.tone} label={row.value} />
                  </dd>
                </div>
              ))}
          </dl>
        </div>
      </section>

      <section className="cfg-group" aria-labelledby="cfg-mqtt">
        <div className="cfg-group__intro">
          <h2 id="cfg-mqtt" className="av-title">
            MQTT
          </h2>
          <p className="av-caption">Kredensial broker Mosquitto. Koneksi dibuat saat aplikasi dimuat, jadi perubahan di sini berlaku setelah halaman dimuat ulang.</p>
        </div>
        <div className="cfg-group__fields">
          <div className="av-form__row">
            <div className="av-field">
              <label className="av-field__label" htmlFor="setting-user">
                Username MQTT
              </label>
              <input id="setting-user" className="av-input" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
            <div className="av-field">
              <label className="av-field__label" htmlFor="setting-pass">
                Password MQTT
              </label>
              <input id="setting-pass" className="av-input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="setting-pass-help" />
              <span id="setting-pass-help" className="av-field__hint">
                Tidak disimpan di browser. Isi lagi setelah memuat ulang.
              </span>
            </div>
          </div>
          <div className="av-field">
            <label className="av-field__label" htmlFor="setting-broker">
              Broker host
            </label>
            <input id="setting-broker" className="av-input" value={brokerHost} placeholder="otomatis" onChange={(e) => setBrokerHost(e.target.value)} aria-describedby="setting-broker-help" />
            <span id="setting-broker-help" className="av-field__hint">
              Kosongkan untuk memakai host dari backend. Isi bila broker berada di mesin lain.
            </span>
          </div>
          <div className="cfg-reconnect">
            <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => window.location.reload()}>
              Muat ulang dan sambungkan
            </button>
            <span className="av-caption">Password yang belum diisi ulang akan kosong setelah memuat ulang.</span>
          </div>

          <dl className="cfg-info">
            <div>
              <dt>Status</dt>
              <dd>
                <StatusIndicator tone={rows[0].tone} label={rows[0].value} />
              </dd>
            </div>
            <div>
              <dt>Broker</dt>
              <dd className="av-num">{client ? `${client.info.host}:${client.info.port}` : "-"}</dd>
            </div>
            <div>
              <dt>WebSocket</dt>
              <dd className="av-num">{client ? `${client.info.host}:${client.info.ws_port}` : "-"}</dd>
            </div>
            <div>
              <dt>Base topic</dt>
              <dd className="av-num">{client ? client.info.base_topic : "-"}</dd>
            </div>
            <div>
              <dt>Perintah</dt>
              <dd>{client ? (client.info.commands_enabled ? "aktif" : "nonaktif") : "-"}</dd>
            </div>
            <div>
              <dt>Topik status</dt>
              <dd className="av-num">{client ? client.info.topics.status : "-"}</dd>
            </div>
            <div>
              <dt>Topik drop</dt>
              <dd className="av-num">{client ? client.info.topics.drop_event : "-"}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="cfg-group" aria-labelledby="cfg-weather">
        <div className="cfg-group__intro">
          <h2 id="cfg-weather" className="av-title">
            Lokasi cuaca BMKG
          </h2>
          <p className="av-caption">Tanpa koordinat manual, prakiraan memakai posisi GPS drone, atau titik default ITENAS Bandung bila GPS belum ada.</p>
        </div>
        <div className="cfg-group__fields">
          <label className="cfg-switch" htmlFor="setting-weather-manual">
            <input id="setting-weather-manual" type="checkbox" checked={weatherUseManual} onChange={(e) => setWeatherUseManual(e.target.checked)} />
            <span>
              <b>Gunakan koordinat manual</b>
              <span className="av-caption">Dipakai halaman Cuaca dan detail cuaca.</span>
            </span>
          </label>
          <div className="av-form__row">
            <div className="av-field">
              <label className="av-field__label" htmlFor="setting-weather-lat">
                Latitude
              </label>
              <input id="setting-weather-lat" className="av-input" type="number" step="any" inputMode="decimal" placeholder="-6.200000" value={weatherLat} onChange={(e) => setWeatherLat(e.target.value)} disabled={!weatherUseManual} aria-invalid={manualError ? true : undefined} />
            </div>
            <div className="av-field">
              <label className="av-field__label" htmlFor="setting-weather-lon">
                Longitude
              </label>
              <input id="setting-weather-lon" className="av-input" type="number" step="any" inputMode="decimal" placeholder="106.816666" value={weatherLon} onChange={(e) => setWeatherLon(e.target.value)} disabled={!weatherUseManual} aria-invalid={manualError ? true : undefined} />
            </div>
          </div>
          {manualError ? <p className="av-field__error">{manualError}</p> : null}
        </div>
      </section>

      <section className="cfg-group" aria-labelledby="cfg-overview">
        <div className="cfg-group__intro">
          <h2 id="cfg-overview" className="av-title">
            Data Overview
          </h2>
          <p className="av-caption">Pilih data penerbangan yang tampil di bawah kartu drone dan peta. Kartu drone dan peta selalu tampil.</p>
          <p className="av-caption av-num" aria-live="polite">
            {shownCount} dari {OVERVIEW_WIDGETS.length} data tampil
          </p>
        </div>
        <div className="cfg-group__fields">
          <ul className="cfg-toggles">
            {OVERVIEW_WIDGETS.map((widget) => {
              const on = !overviewHidden.includes(widget.id);
              return (
                <li key={widget.id}>
                  <button type="button" role="switch" aria-checked={on} className="cfg-toggle" onClick={() => setOverviewWidget(widget.id, !on)}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d={widget.icon} />
                    </svg>
                    <span className="cfg-toggle__name">{widget.label}</span>
                    <span className="cfg-toggle__hint">{widget.hint}</span>
                    <span className="cfg-toggle__state">{on ? "Tampil" : "Sembunyi"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="cfg-reconnect">
            <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => setOverviewHidden([])} disabled={overviewHidden.length === 0}>
              Tampilkan semua
            </button>
            <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={() => setOverviewHidden(OVERVIEW_WIDGETS.map((w) => w.id))} disabled={shownCount === 0}>
              Sembunyikan semua
            </button>
          </div>
        </div>
      </section>

      <section className="cfg-group" aria-labelledby="cfg-display">
        <div className="cfg-group__intro">
          <h2 id="cfg-display" className="av-title">
            Tampilan
          </h2>
          <p className="av-caption">Tema juga bisa diganti dari tombol di header.</p>
        </div>
        <div className="cfg-group__fields">
          <fieldset className="cfg-radios">
            <legend className="av-field__label">Tema</legend>
            <label>
              <input type="radio" name="setting-theme" checked={theme === "light"} onChange={() => setTheme("light")} /> Terang
            </label>
            <label>
              <input type="radio" name="setting-theme" checked={theme === "dark"} onChange={() => setTheme("dark")} /> Gelap
            </label>
          </fieldset>
        </div>
      </section>
    </div>
  );
}
