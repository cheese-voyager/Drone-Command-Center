import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { CardHead } from "../components/av/CardHead";
import { Insight } from "../components/av/Insight";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { useLinkSnapshot } from "../components/layout/LinkStatus";
import { linkRows } from "../components/layout/linkHealth";
import { useBackendUrl } from "../hooks/useBackendUrl";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";
import { WIDGET_META, useOverviewWidgets } from "../store/overviewWidgetsStore";
import { useState } from "react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { getInitialLanguage, persistLanguage } from "../i18n";
import { isValidCoord } from "../utils/geo";
import { interpretLink } from "../utils/interpret";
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

/** Widget panel monitoring Overview: tombol atur, tampil/sembunyi per widget, dan reset. Urutan dan ukuran diatur langsung di Overview. */
function OverviewWidgetSettings() {
  const layout = useOverviewWidgets((s) => s.layout);
  const customizable = useOverviewWidgets((s) => s.customizable);
  const setCustomizable = useOverviewWidgets((s) => s.setCustomizable);
  const setVisible = useOverviewWidgets((s) => s.setVisible);
  const reset = useOverviewWidgets((s) => s.reset);
  const [resetDone, setResetDone] = useState(false);
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="av-card cfg-group" aria-labelledby="cfg-widgets">
      <CardHead id="cfg-widgets" title="Widget Overview" sub="Urutan dan ukuran diatur di Overview." />
      <div className="cfg-group__fields">
        <label className="cfg-switch" htmlFor="setting-widgets-custom">
          <input id="setting-widgets-custom" type="checkbox" checked={customizable} onChange={(e) => setCustomizable(e.target.checked)} />
          <span>
            <b>Tampilkan tombol Atur widget</b>
            <span className="av-caption">Bila mati, susunan tetap dipakai tetapi terkunci.</span>
          </span>
        </label>
        <fieldset className="cfg-widgets">
          <legend className="av-field__label">Widget yang tampil</legend>
          {layout.map((slot) => {
            const meta = WIDGET_META[slot.id];
            return (
              <label key={slot.id} className="cfg-switch" htmlFor={`setting-widget-${slot.id}`}>
                <input id={`setting-widget-${slot.id}`} type="checkbox" checked={slot.visible} disabled={meta.locked} onChange={(e) => setVisible(slot.id, e.target.checked)} />
                <span>
                  <b>{meta.title}</b>
                  {meta.locked ? <span className="av-caption">Selalu tampil</span> : null}
                </span>
              </label>
            );
          })}
        </fieldset>
        <div className="cfg-reconnect">
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => setConfirming(true)}>
            Reset susunan default
          </button>
          <span className="av-caption" role="status">
            {resetDone ? "Susunan kembali ke default." : ""}
          </span>
        </div>
        {/* Dialog dan teks yang sama dengan reset di Overview. */}
        <ConfirmDialog
          open={confirming}
          title="Kembalikan susunan default?"
          message="Urutan, ukuran, dan widget yang disembunyikan kembali ke susunan awal. Data telemetri tidak terpengaruh."
          confirmLabel="Reset susunan"
          danger={false}
          onConfirm={() => {
            reset();
            setConfirming(false);
            setResetDone(true);
          }}
          onCancel={() => setConfirming(false)}
        />
      </div>
    </section>
  );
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
  const [language, setLanguage] = useState(() => getInitialLanguage());
  const dummyMode = useSettingsStore((state) => state.dummyMode);
  const setDummyMode = useSettingsStore((state) => state.setDummyMode);
  // Masuk simulasi memutus Stop darurat dari drone, jadi ditolak selama drone nyata ARMED.
  const realArmed = useDroneStore((state) => !dummyMode && !state.stale && state.status?.armed === true);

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
    <div className="av-page cfg">
      <header className="av-pagehead">
        <h1 className="av-heading">Pengaturan</h1>
        <p className="av-caption">Tersimpan otomatis di browser ini. Password MQTT tidak disimpan.</p>
      </header>

      <div className="cfg-col">
        <section className="av-card cfg-group" aria-labelledby="cfg-source">
          <CardHead id="cfg-source" title="Sumber data" sub="Mati lagi setelah halaman dimuat ulang." />
          <div className="cfg-group__fields">
            <label className="cfg-switch" htmlFor="setting-dummy">
              <input id="setting-dummy" type="checkbox" checked={dummyMode} disabled={realArmed} onChange={(e) => setDummyMode(e.target.checked)} />
              <span>
                <b>Mode simulasi</b>
                <span className="av-caption">
                  {realArmed ? "Terkunci selama drone ARMED, karena simulasi memutus Stop darurat dari drone." : "Telemetri, drop, dan kamera buatan. Koneksi ke drone diputus dan data di layar dikosongkan."}
                </span>
              </span>
            </label>
          </div>
        </section>

        <section className="av-card cfg-group" aria-labelledby="cfg-backend">
          <CardHead id="cfg-backend" title="Koneksi backend" sub="FastAPI di Raspberry Pi: REST, kamera, GET /mqtt." />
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
          </div>
        </section>

        <section className="av-card cfg-group" aria-labelledby="cfg-weather">
          <CardHead id="cfg-weather" title="Lokasi cuaca BMKG" sub="Default: GPS drone, lalu ITENAS Bandung." />
          <div className="cfg-group__fields">
            <label className="cfg-switch" htmlFor="setting-weather-manual">
              <input id="setting-weather-manual" type="checkbox" checked={weatherUseManual} onChange={(e) => setWeatherUseManual(e.target.checked)} />
              <span>
                <b>Gunakan koordinat manual</b>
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
      </div>

      <div className="cfg-col">
        <section className="av-card cfg-group" aria-labelledby="cfg-mqtt">
          <CardHead id="cfg-mqtt" title="MQTT" sub="Broker Mosquitto. Berlaku setelah muat ulang." />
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
                  Tidak disimpan. Isi lagi setelah muat ulang.
                </span>
              </div>
            </div>
            <div className="av-field">
              <label className="av-field__label" htmlFor="setting-broker">
                Broker host
              </label>
              <input id="setting-broker" className="av-input" value={brokerHost} placeholder="otomatis" onChange={(e) => setBrokerHost(e.target.value)} aria-describedby="setting-broker-help" />
              <span id="setting-broker-help" className="av-field__hint">
                Kosong: host dari backend.
              </span>
            </div>
            <div className="cfg-reconnect">
              <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => window.location.reload()}>
                Muat ulang dan sambungkan
              </button>
            </div>
          </div>
        </section>

        <section className="av-card cfg-group" aria-labelledby="cfg-display">
          <CardHead id="cfg-display" title="Tampilan dan bahasa" />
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
            <fieldset className="cfg-radios">
              <legend className="av-field__label">Bahasa landing page</legend>
              {(["id", "en"] as const).map((code) => (
                <label key={code}>
                  <input
                    type="radio"
                    name="setting-language"
                    checked={language === code}
                    onChange={() => {
                      persistLanguage(code);
                      setLanguage(code);
                    }}
                  />{" "}
                  {code === "id" ? "Indonesia" : "English"}
                </label>
              ))}
              <p className="av-field__hint">Dashboard hanya tersedia dalam bahasa Indonesia.</p>
            </fieldset>
          </div>
        </section>
      </div>

      <div className="cfg-col">
        <section className="av-card cfg-group" aria-labelledby="cfg-diag">
          <CardHead id="cfg-diag" title="Diagnostik koneksi" sub="dibaca langsung dari tautan yang aktif" />
          <div className="cfg-group__fields">
            <Insight insight={interpretLink(snapshot)} />
            <dl className="cfg-info">
              {rows.map((row) => (
                <div key={row.key}>
                  <dt>{row.label}</dt>
                  <dd>
                    <StatusIndicator tone={row.tone} label={row.value} />
                  </dd>
                </div>
              ))}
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
      </div>

      <div className="cfg-col">
        <OverviewWidgetSettings />
      </div>
    </div>
  );
}
