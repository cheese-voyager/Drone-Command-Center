import { Link } from "react-router-dom";
import { CardHead } from "../components/av/CardHead";
import { Kpi } from "../components/av/Kpi";
import { StatusIndicator, type Tone } from "../components/av/StatusIndicator";
import { usePager } from "../components/ui/Pager";
import { useWeather } from "../hooks/useWeather";
import type { BmkgSlot } from "../api/bmkg";
import { distanceKm } from "../utils/geo";
import { fmtCoord, fmtNumber } from "../utils/format";
import { FLIGHT_LIMITS, assessSlot, fmtAnalysis, fmtSlotClock, fmtSlotDay, pickCurrentSlot, upcomingSlots, windText, type RiskLevel } from "../utils/weather";
import { SOURCE_LABEL, useWeatherLocation } from "./weather/useWeatherLocation";
import "../styles/pages/weather.css";

const RISK: Record<RiskLevel, { tone: Tone; label: string }> = {
  ok: { tone: "ok", label: "Aman" },
  warn: { tone: "warn", label: "Waspada" },
  bad: { tone: "danger", label: "Buruk" },
};

const RADAR_MAX_KMH = 40;
const radarR = (kmh: number) => (Math.min(kmh, RADAR_MAX_KMH) / RADAR_MAX_KMH) * 60;

/**
 * Radar angin: titik berada di arah datang angin (wd_deg BMKG), jaraknya dari pusat adalah kecepatan.
 * Dua lingkaran dalam adalah batas waspada dan maksimum, jadi titik di luar lingkaran luar berarti jangan terbang.
 */
function WindRadar({ slot }: { slot: BmkgSlot }) {
  const { wd_deg: deg, ws } = slot;
  const tone = ws === null ? undefined : ws > FLIGHT_LIMITS.windMaxKmh ? "danger" : ws > FLIGHT_LIMITS.windWarnKmh ? "warn" : "ok";
  return (
    <svg className="we-rose" data-tone={tone} viewBox="0 0 160 160" width="148" height="148" role="img" aria-label={`Radar angin: ${windText(slot)}, maksimum ${FLIGHT_LIMITS.windMaxKmh} km/jam`}>
      <circle cx="80" cy="80" r={radarR(RADAR_MAX_KMH)} />
      <circle cx="80" cy="80" r={radarR(FLIGHT_LIMITS.windWarnKmh)} className="we-rose__warn" />
      <circle cx="80" cy="80" r={radarR(FLIGHT_LIMITS.windMaxKmh)} className="we-rose__max" />
      <path d="M80 20v120M20 80h120" className="we-rose__axis" />
      <text x="80" y="14" textAnchor="middle">U</text>
      <text x="152" y="84" textAnchor="middle">T</text>
      <text x="80" y="156" textAnchor="middle">S</text>
      <text x="8" y="84" textAnchor="middle">B</text>
      {deg !== null && ws !== null ? (
        <g transform={`rotate(${deg} 80 80)`} className="we-rose__wind">
          <line x1="80" y1="80" x2="80" y2={80 - radarR(ws)} />
          <circle cx="80" cy={80 - radarR(ws)} r="5" />
        </g>
      ) : null}
    </svg>
  );
}

export function WeatherPage() {
  const { lat, lon, source, weatherUseManual, manualValid, usingDefault } = useWeatherLocation();
  const weather = useWeather(lat, lon);
  const current = pickCurrentSlot(weather.slots);
  const risk = current ? assessSlot(current) : null;
  const place = weather.location;
  const loading = weather.status === "loading";
  const next = upcomingSlots(weather.slots, 8);
  const { rows: slotRows, pager } = usePager(weather.slots, 5,"slot prakiraan");
  const distance = place && lat !== null && lon !== null ? distanceKm(lat, lon, place.lat, place.lon) : null;

  return (
    <div className="av-page we">
      <header className="av-pagehead">
        <div className="av-pagehead__title">
          <h1 className="av-heading">Cuaca</h1>
        </div>
        <div className="av-pagehead__actions">
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={weather.reload} disabled={loading || lat === null || lon === null}>
            {loading ? "Memuat" : "Muat ulang"}
          </button>
          <Link className="av-btn av-btn--ghost av-btn--sm" to="/settings">
            Atur lokasi
          </Link>
        </div>
      </header>

      {weatherUseManual && !manualValid ? (
        <p className="we-notice" data-tone="danger" role="alert">
          <StatusIndicator tone="danger" label="Koordinat manual belum valid. Isi latitude dan longitude di Pengaturan, atau matikan koordinat manual." />
        </p>
      ) : null}
      {usingDefault ? (
        <p className="we-notice">
          <StatusIndicator tone="offline" label="GPS belum tersedia. Prakiraan untuk lokasi default ITENAS Bandung." />
        </p>
      ) : null}

      {weather.status === "error" ? (
        <p className="av-field__error">{weather.error}</p>
      ) : !current || !place ? (
        <p className="av-empty">{lat === null ? "Koordinat belum tersedia" : loading || weather.status === "idle" ? "Memuat prakiraan" : "Prakiraan tidak tersedia"}</p>
      ) : (
        <>
          <div className="we-hero">
            <section className="av-card we-now" aria-labelledby="we-now-title">
              <CardHead id="we-now-title" title="Kondisi saat ini" sub={`${fmtSlotDay(current)} ${fmtSlotClock(current)} WIB`} />
              <p className="we-place">
                <b>
                  {place.desa}, {place.kecamatan}
                </b>
                <span className="av-caption">
                  {place.kotkab} · {place.provinsi}
                  {distance !== null ? ` · ${distance < 1 ? `${Math.round(distance * 1000)} m` : `${fmtNumber(distance)} km`} dari titik` : ""}
                </span>
                <span className="av-caption">
                  {SOURCE_LABEL[source]} · {lat !== null && lon !== null ? fmtCoord(lat, lon) : "-"}
                </span>
              </p>
              <p className="we-temp">
                {current.image ? <img src={current.image} alt="" width={72} height={72} /> : null}
                <span className="av-num">{current.t ?? "-"}</span>
                <span className="we-temp__unit">°C</span>
              </p>
              <p className="we-desc">
                <span className="av-title">{current.weather_desc ?? "-"}</span>
              </p>
            </section>

            <section className="av-card we-risk" aria-labelledby="we-risk-title" data-tone={risk ? RISK[risk.level].tone : undefined}>
              <CardHead id="we-risk-title" title="Penilaian terbang" sub="kondisi sekarang terhadap batas operasi" />
              {risk ? (
                <>
                  <StatusIndicator tone={RISK[risk.level].tone} label={risk.level === "ok" ? "Aman untuk terbang" : risk.level === "warn" ? "Perlu waspada" : "Tidak disarankan terbang"} />
                  {risk.reasons.length > 0 ? <p>{risk.reasons.join(", ")}.</p> : <p className="av-caption">Tidak ada faktor risiko.</p>}
                </>
              ) : null}
              <dl className="we-limits" aria-label="Batas operasi">
                <div>
                  <dt>Angin</dt>
                  <dd>waspada &gt; {FLIGHT_LIMITS.windWarnKmh}, maks {FLIGHT_LIMITS.windMaxKmh} km/jam</dd>
                </div>
                <div>
                  <dt>Hujan</dt>
                  <dd>di bawah {FLIGHT_LIMITS.rainMaxMm} mm</dd>
                </div>
                <div>
                  <dt>Jarak pandang</dt>
                  <dd>min {FLIGHT_LIMITS.visMinM / 1000} km</dd>
                </div>
              </dl>
            </section>

            <section className="av-card we-wind" aria-labelledby="we-wind-title">
              <CardHead id="we-wind-title" title="Radar angin" sub={`lingkaran merah: batas ${FLIGHT_LIMITS.windMaxKmh} km/jam`} />
              <div className="we-wind__body">
                <WindRadar slot={current} />
                <p>
                  <span className="we-wind__speed av-num">{current.ws ?? "-"}</span>
                  <span className="av-caption"> km/jam</span>
                  <span className="we-wind__dir">{windText(current)}</span>
                </p>
              </div>
            </section>
          </div>

          <section className="av-kpis" aria-label="Kondisi pendukung">
            <Kpi icon="drop" label="Kelembapan" value={current.hu !== null ? String(current.hu) : null} unit="%" />
            <Kpi icon="cloud" label="Curah hujan" value={current.tp !== null ? String(current.tp) : null} unit="mm" note={`batas di bawah ${FLIGHT_LIMITS.rainMaxMm} mm`} />
            <Kpi icon="eye" label="Jarak pandang" value={current.vs_text ?? null} note={`minimum ${FLIGHT_LIMITS.visMinM / 1000} km`} />
            <Kpi icon="cloud" label="Tutupan awan" value={current.tcc !== null ? String(current.tcc) : null} unit="%" />
          </section>

          {next.length > 0 ? (
            <section className="av-card we-section we-next" aria-labelledby="we-next-title">
              <CardHead id="we-next-title" title="Prakiraan berikutnya" sub="per 3 jam" />
              <ol className="we-timeline">
                {next.map((slot, index) => {
                  const r = RISK[assessSlot(slot).level];
                  const day = fmtSlotDay(slot);
                  const newDay = index === 0 || day !== fmtSlotDay(next[index - 1]);
                  return (
                    <li key={slot.datetime ?? slot.local_datetime ?? index} data-newday={newDay || undefined}>
                      <span className="we-timeline__day av-caption">{newDay ? day : ""}</span>
                      <span className="we-timeline__time av-num">{fmtSlotClock(slot)}</span>
                      {slot.image ? <img src={slot.image} alt={slot.weather_desc ?? ""} width={36} height={36} /> : <span className="av-caption">{slot.weather_desc ?? "-"}</span>}
                      <span className="we-timeline__temp av-num">{slot.t !== null ? `${slot.t}°` : "-"}</span>
                      <span className="av-caption av-num">{slot.ws !== null ? `${slot.ws} km/j` : "-"}</span>
                      <span className="av-caption av-num">{slot.tp !== null ? `${slot.tp} mm` : "-"}</span>
                      <StatusIndicator tone={r.tone} label={r.label} />
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : null}
        </>
      )}

      <section className="av-card we-section we-all" aria-labelledby="we-all-title">
        <CardHead id="we-all-title" title="Semua slot prakiraan" sub={`${weather.slots.length} slot`} />
        {weather.slots.length === 0 ? (
          <p className="av-empty">{loading ? "Memuat prakiraan" : "Prakiraan tidak tersedia"}</p>
        ) : (
          <div className="av-tablewrap__scroll">
            <table className="av-table">
              <thead>
                <tr>
                  <th scope="col">Hari</th>
                  <th scope="col">Jam</th>
                  <th scope="col">Kondisi</th>
                  <th scope="col">Suhu</th>
                  <th scope="col">Angin</th>
                  <th scope="col">Lembap</th>
                  <th scope="col">Hujan</th>
                  <th scope="col">Pandang</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {slotRows.map((slot, index) => {
                  const r = RISK[assessSlot(slot).level];
                  return (
                    <tr key={slot.datetime ?? slot.local_datetime ?? index}>
                      <td data-label="Hari">{fmtSlotDay(slot)}</td>
                      <td data-label="Jam" className="av-num">{fmtSlotClock(slot)}</td>
                      <td data-label="Kondisi">{slot.weather_desc ?? "-"}</td>
                      <td data-label="Suhu" className="av-num">{slot.t !== null ? `${slot.t}°C` : "-"}</td>
                      <td data-label="Angin">{windText(slot)}</td>
                      <td data-label="Lembap" className="av-num">{slot.hu !== null ? `${slot.hu}%` : "-"}</td>
                      <td data-label="Hujan" className="av-num">{slot.tp !== null ? `${slot.tp} mm` : "-"}</td>
                      <td data-label="Pandang">{slot.vs_text ?? "-"}</td>
                      <td data-label="Status">
                        <StatusIndicator tone={r.tone} label={r.label} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="av-tablewrap__head">
          {current ? <p className="av-caption">Sumber: BMKG (cuaca.bmkg.go.id) · rilis {fmtAnalysis(current.analysis_date)}</p> : null}
          {pager}
        </div>
      </section>
    </div>
  );
}
