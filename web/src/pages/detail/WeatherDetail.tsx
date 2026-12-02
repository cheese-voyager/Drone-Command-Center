import { Card } from "../../components/ui/Card";
import { WeatherBrief } from "../../components/weather/WeatherBrief";
import { DetailEmpty, DetailMetrics } from "../../components/detail/DetailPrimitives";
import { StatusIndicator, type Tone } from "../../components/av/StatusIndicator";
import { useWeather } from "../../hooks/useWeather";
import { fmtCoord, fmtNumber } from "../../utils/format";
import { assessSlot, fmtSlotClock, fmtSlotDay, windText, type RiskLevel } from "../../utils/weather";
import { SOURCE_LABEL, useWeatherLocation } from "../weather/useWeatherLocation";

const RISK: Record<RiskLevel, { tone: Tone; label: string }> = {
  ok: { tone: "ok", label: "Aman" },
  warn: { tone: "warn", label: "Waspada" },
  bad: { tone: "danger", label: "Buruk" },
};

export function WeatherDetailPage() {
  const { lat, lon, source, weatherUseManual, manualValid, usingDefault } = useWeatherLocation();
  const weather = useWeather(lat, lon);
  const place = weather.location;

  return (
    <div className="av-detail__grid">
      {weatherUseManual && !manualValid ? (
        <p className="av-panel--wide" role="alert">
          <StatusIndicator tone="danger" label="Koordinat manual belum valid. Perbaiki di Pengaturan atau matikan koordinat manual." />
        </p>
      ) : null}
      {usingDefault ? (
        <p className="av-panel--wide">
          <StatusIndicator tone="offline" label="GPS drone belum tersedia. Prakiraan memakai lokasi default ITENAS Bandung." />
        </p>
      ) : null}

      <Card title="Lokasi prakiraan" meta={SOURCE_LABEL[source]}>
        <DetailMetrics
          className="grid-2"
          items={[
            { label: "Koordinat", value: fmtCoord(lat, lon) },
            { label: "Wilayah", value: place ? `${place.desa}, ${place.kecamatan}` : "-" },
            { label: "Kabupaten", value: place?.kotkab ?? "-" },
            { label: "Provinsi", value: place?.provinsi ?? "-" },
            { label: "Jarak dari titik", value: place?.distance === undefined ? "-" : `${fmtNumber(place.distance, 1)} km` },
            { label: "Kode BMKG", value: place?.adm4 ?? "-" },
          ]}
        />
      </Card>

      <Card
        title="Kondisi saat ini"
        meta="BMKG"
        actions={
          <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={weather.reload} disabled={weather.status === "loading"}>
            {weather.status === "loading" ? "Memuat" : "Muat ulang"}
          </button>
        }
      >
        {lat === null || lon === null ? <DetailEmpty>Koordinat belum tersedia.</DetailEmpty> : <WeatherBrief weather={weather} slots={12} compact />}
      </Card>

      <Card title="Semua slot prakiraan" meta={`${weather.slots.length} slot`} className="av-panel--wide">
        {weather.slots.length === 0 ? (
          <DetailEmpty>Belum ada data prakiraan.</DetailEmpty>
        ) : (
          <div className="av-tablewrap__scroll">
            <table className="av-table">
              <thead>
                <tr>
                  <th scope="col">Hari</th>
                  <th scope="col">Jam</th>
                  <th scope="col">Cuaca</th>
                  <th scope="col">Suhu</th>
                  <th scope="col">Angin</th>
                  <th scope="col">Lembap</th>
                  <th scope="col">Hujan</th>
                  <th scope="col">Pandang</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {weather.slots.map((slot, index) => {
                  const r = RISK[assessSlot(slot).level];
                  return (
                    <tr key={slot.datetime ?? slot.local_datetime ?? index}>
                      <td>{fmtSlotDay(slot)}</td>
                      <td className="av-num">{fmtSlotClock(slot)}</td>
                      <td>{slot.weather_desc ?? "-"}</td>
                      <td className="av-num">{slot.t === null ? "-" : `${slot.t}°C`}</td>
                      <td>{windText(slot)}</td>
                      <td className="av-num">{slot.hu === null ? "-" : `${slot.hu}%`}</td>
                      <td className="av-num">{slot.tp === null ? "-" : `${slot.tp} mm`}</td>
                      <td>{slot.vs_text ?? "-"}</td>
                      <td>
                        <StatusIndicator tone={r.tone} label={r.label} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
