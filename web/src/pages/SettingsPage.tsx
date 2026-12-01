import { useEffect, useState } from "react";
import { Card } from "../components/ui/Card";
import { PageHeader } from "../components/layout/PageHeader";
import { useBackendUrl } from "../hooks/useBackendUrl";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";
import { isValidCoord } from "../utils/geo";

export function SettingsPage() {
  const { apiUrl, username, password, brokerHost, setConnectionSettings } = useBackendUrl();
  const [draftApiUrl, setDraftApiUrl] = useState(apiUrl);
  const [draftUsername, setDraftUsername] = useState(username);
  const [draftPassword, setDraftPassword] = useState(password);
  const [draftBrokerHost, setDraftBrokerHost] = useState(brokerHost);
  const client = useDroneStore((state) => state.client);
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const mqttConnected = useDroneStore((state) => state.mqttConnected);
  const bridgeOnline = useDroneStore((state) => state.bridgeOnline);
  const weatherUseManual = useSettingsStore((state) => state.weatherUseManual);
  const weatherLat = useSettingsStore((state) => state.weatherLat);
  const weatherLon = useSettingsStore((state) => state.weatherLon);
  const setWeatherUseManual = useSettingsStore((state) => state.setWeatherUseManual);
  const setWeatherLat = useSettingsStore((state) => state.setWeatherLat);
  const setWeatherLon = useSettingsStore((state) => state.setWeatherLon);
  const [saved, setSaved] = useState(false);
  const [connectionError, setConnectionError] = useState("");

  useEffect(() => {
    setDraftApiUrl(apiUrl);
    setDraftUsername(username);
    setDraftPassword(password);
    setDraftBrokerHost(brokerHost);
  }, [apiUrl, username, password, brokerHost]);

  const normalizedApiUrl = draftApiUrl.trim() || "http://localhost:8000";
  const validApiUrl = (() => {
    try {
      const parsed = new URL(normalizedApiUrl);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  })();
  const connectionChanged = draftApiUrl !== apiUrl || draftUsername !== username
    || draftPassword !== password || draftBrokerHost !== brokerHost;

  const manualLat = Number(weatherLat);
  const manualLon = Number(weatherLon);
  const manualFilled = weatherLat.trim() !== "" && weatherLon.trim() !== "";
  const manualValid = manualFilled && Number.isFinite(manualLat) && Number.isFinite(manualLon) && isValidCoord(manualLat, manualLon);
  const manualError = weatherUseManual && !manualValid ? "Isi latitude (-90..90) dan longitude (-180..180) yang valid." : "";

  const save = () => {
    if (!validApiUrl) {
      setConnectionError("Alamat backend harus berupa URL http:// atau https:// yang valid.");
      return;
    }
    setConnectionError("");
    setConnectionSettings({
      apiUrl: normalizedApiUrl,
      username: draftUsername.trim(),
      password: draftPassword,
      brokerHost: draftBrokerHost.trim(),
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="page-fit">
      <PageHeader
        className="feature-page-head"
        eyebrow="Konfigurasi sistem"
        title="Pengaturan"
        description="Atur alamat backend, kredensial MQTT, dan sumber lokasi prakiraan cuaca. Perubahan disimpan di browser perangkat ini."
        detail={{ label: "Detail cuaca", to: "/detail/cuaca" }}
        meta={
          <div className="page-stats" aria-label="Ringkasan pengaturan">
            <span>
              Backend <b>{backendOnline ? "Online" : "Offline"}</b>
            </span>
            <span>
              MQTT browser <b>{mqttConnected ? "Terhubung" : "Terputus"}</b>
            </span>
            <span>
              Publisher <b>{bridgeOnline ? "Online" : "Offline"}</b>
            </span>
            <span>
              Lokasi cuaca <b>{weatherUseManual ? "Manual" : "GPS drone"}</b>
            </span>
            <span>
              Koordinat{" "}
              <b>{weatherLat.trim() && weatherLon.trim() ? `${weatherLat}, ${weatherLon}` : "-"}</b>
            </span>
          </div>
        }
        source="localStorage browser"
        legend={[
          { label: "Koneksi", tone: "info" },
          { label: "Lokasi cuaca", tone: "weather" },
        ]}
        actions={
          <>
            <button className="btn btn-primary btn-sm" onClick={save} disabled={!validApiUrl || !connectionChanged}>
              Simpan koneksi
            </button>
            {saved ? <span className="hint">Pengaturan koneksi disimpan. Menghubungkan ulang...</span> : null}
          </>
        }
      />
      <div className="fit-2col">
        <Card title="Backend" className="fit-card">
          <label className="label" htmlFor="setting-api">Alamat API</label>
          <input id="setting-api" className="input" value={draftApiUrl} onChange={(e) => setDraftApiUrl(e.target.value)} placeholder="http://192.168.1.10:8000" />
          <label className="label" htmlFor="setting-user">Username MQTT</label>
          <input id="setting-user" className="input" value={draftUsername} onChange={(e) => setDraftUsername(e.target.value)} autoComplete="username" />
          <label className="label" htmlFor="setting-pass">Password MQTT</label>
          <input id="setting-pass" className="input" type="password" value={draftPassword} onChange={(e) => setDraftPassword(e.target.value)} autoComplete="new-password" />
          <label className="label" htmlFor="setting-broker">Broker Host (opsional)</label>
          <input id="setting-broker" className="input" value={draftBrokerHost} onChange={(e) => setDraftBrokerHost(e.target.value)} placeholder="Kosongkan untuk mengikuti host backend" />
          {connectionError ? <p className="field-error">{connectionError}</p> : null}
          {!validApiUrl ? <p className="field-error">Masukkan URL backend yang valid, misalnya http://192.168.1.10:8000.</p> : null}
          {connectionChanged ? <p className="hint">Perubahan koneksi belum diterapkan. Tekan Simpan koneksi untuk menyambungkan ulang.</p> : <p className="hint">Kredensial MQTT disimpan hanya pada sesi browser; password tidak ditulis ke penyimpanan lokal.</p>}

          <div className="metric-label" style={{ marginTop: "var(--space-4)" }}>
            Lokasi cuaca BMKG
          </div>
          <label className="check-row compact" htmlFor="setting-weather-manual">
            <input
              id="setting-weather-manual"
              type="checkbox"
              checked={weatherUseManual}
              onChange={(e) => setWeatherUseManual(e.target.checked)}
            />
            <div className="grow">
              Gunakan koordinat manual
              <small>Jika tidak aktif, cuaca memakai posisi GPS drone.</small>
            </div>
          </label>
          <div className="grid grid-2" style={{ gap: "var(--space-3)" }}>
            <div>
              <label className="label" htmlFor="setting-weather-lat">Latitude</label>
              <input
                id="setting-weather-lat"
                className="input"
                type="number"
                step="any"
                inputMode="decimal"
                placeholder="-6.200000"
                value={weatherLat}
                onChange={(e) => setWeatherLat(e.target.value)}
                disabled={!weatherUseManual}
              />
            </div>
            <div>
              <label className="label" htmlFor="setting-weather-lon">Longitude</label>
              <input
                id="setting-weather-lon"
                className="input"
                type="number"
                step="any"
                inputMode="decimal"
                placeholder="106.816666"
                value={weatherLon}
                onChange={(e) => setWeatherLon(e.target.value)}
                disabled={!weatherUseManual}
              />
            </div>
          </div>
          {manualError ? <p className="field-error">{manualError}</p> : null}
          {!manualError ? <p className="hint">Koordinat ini dipakai pada halaman detail cuaca.</p> : null}
        </Card>
        <Card title="Koneksi MQTT" meta={mqttConnected ? "Terhubung" : "Terputus"} className="fit-card">
          <dl className="kv">
            <dt>Status</dt>
            <dd>{mqttConnected ? "terhubung dari browser" : "belum terhubung dari browser"}</dd>
            <dt>Publisher backend</dt>
            <dd>{bridgeOnline ? "online" : "offline / belum terdeteksi"}</dd>
            <dt>Broker</dt>
            <dd>{client ? `${client.info.host}:${client.info.port}` : "-"}</dd>
            <dt>WebSocket</dt>
            <dd>{client ? `${client.info.host}:${client.info.ws_port}` : "-"}</dd>
            <dt>Base topic</dt>
            <dd>{client ? client.info.base_topic : "-"}</dd>
            <dt>Perintah</dt>
            <dd>{client ? (client.info.commands_enabled ? "aktif" : "nonaktif") : "-"}</dd>
            <dt>Topik status</dt>
            <dd>{client ? client.info.topics.status : "-"}</dd>
            <dt>Topik drop</dt>
            <dd>{client ? client.info.topics.drop_event : "-"}</dd>
          </dl>
        </Card>
      </div>
    </div>
  );
}
