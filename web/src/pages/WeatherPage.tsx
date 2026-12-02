import { Link } from "react-router-dom";
import { DetailLink } from "../components/detail/DetailLink";
import { StatusIndicator, type Tone } from "../components/av/StatusIndicator";
import { useWeather } from "../hooks/useWeather";
import type { BmkgSlot } from "../api/bmkg";
import { distanceKm } from "../utils/geo";
import { fmtCoord, fmtNumber } from "../utils/format";
import { assessSlot, fmtAnalysis, fmtSlotClock, fmtSlotDay, pickCurrentSlot, upcomingSlots, windText, type RiskLevel } from "../utils/weather";
import { SOURCE_LABEL, useWeatherLocation } from "./weather/useWeatherLocation";
import "../styles/pages/weather.css";

const RISK: Record<RiskLevel, { tone: Tone; label: string }> = {
  ok: { tone: "ok", label: "Aman" },
  warn: { tone: "warn", label: "Waspada" },
  bad: { tone: "danger", label: "Buruk" },
};

/** Arah angin: panah menunjuk ke arah angin bertiup (wd_deg BMKG adalah arah datang). */
function WindRose({ slot }: { slot: BmkgSlot }) {
  const deg = slot.wd_deg;
  return (
    <svg className="we-rose" viewBox="0 0 96 96" width="96" height="96" aria-hidden>
      <circle cx="48" cy="48" r="44" />
      {[0, 90, 180, 270].map((a) => (
        <line key={a} x1="48" y1="6" x2="48" y2="13" transform={`rotate(${a} 48 48)`} />
      ))}
      <text x="48" y="25" textAnchor="middle">U</text>
      <text x="76" y="52" textAnchor="middle">T</text>
      <text x="48" y="80" textAnchor="middle">S</text>
      <text x="20" y="52" textAnchor="middle">B</text>
      {deg !== null ? <path className="we-rose__arrow" d="M48 22 L54 52 L48 47 L42 52 Z" transform={`rotate(${deg + 180} 48 48)`} /> : null}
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
  const distance = place && lat !== null && lon !== null ? distanceKm(lat, lon, place.lat, place.lon) : null;

  return (
    <div className="we">
      <header className="we-head">
        <div className="we-head__title">
          <p className="av-label">Lingkungan · prakiraan BMKG</p>
          <h1 className="av-heading">Cuaca</h1>
        </div>
        <div className="we-head__actions">
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={weather.reload} disabled={loading || lat === null || lon === null}>
            {loading ? "Memuat" : "Muat ulang"}
          </button>
          <Link className="av-btn av-btn--ghost av-btn--sm" to="/settings">
            Atur lokasi
          </Link>
          <DetailLink to="/detail/cuaca" label="Buka detail cuaca" />
        </div>
      </header>

      {weatherUseManual && !manualValid ? (
        <p className="we-notice" data-tone="danger" role="alert">
          <StatusIndicator tone="danger" label="Koordinat manual belum valid. Isi latitude dan longitude di Pengaturan, atau matikan koordinat manual." />
        </p>
      ) : null}
      {usingDefault ? (
        <p className="we-notice">
          <StatusIndicator tone="offline" label="Posisi GPS drone belum tersedia. Menampilkan prakiraan untuk lokasi default ITENAS Bandung." />
        </p>
      ) : null}

      {weather.status === "error" ? (
        <p className="av-field__error">{weather.error}</p>
      ) : !current || !place ? (
        <p className="av-empty">{lat === null ? "Koordinat belum tersedia." : loading || weather.status === "idle" ? "Memuat prakiraan BMKG" : "Belum ada prakiraan untuk lokasi ini."}</p>
      ) : (
        <>
          <section className="we-hero" aria-labelledby="we-now-title">
            <h2 id="we-now-title" className="av-sr-only">
              Kondisi saat ini
            </h2>
            <div className="we-now">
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
                <span className="av-caption">
                  {fmtSlotClock(current)} WIB · {fmtSlotDay(current)}
                </span>
              </p>
            </div>

            <div className="we-risk" data-tone={risk ? RISK[risk.level].tone : undefined}>
              <span className="av-label">Penilaian terbang</span>
              {risk ? (
                <>
                  <StatusIndicator tone={RISK[risk.level].tone} label={risk.level === "ok" ? "Aman untuk terbang" : risk.level === "warn" ? "Perlu waspada" : "Tidak disarankan terbang"} />
                  {risk.reasons.length > 0 ? <p>{risk.reasons.join(", ")}.</p> : <p className="av-caption">Tidak ada faktor risiko pada slot ini.</p>}
                </>
              ) : null}
            </div>

            <div className="we-wind">
              <span className="av-label">Angin</span>
              <div className="we-wind__body">
                <WindRose slot={current} />
                <p>
                  <span className="we-wind__speed av-num">{current.ws ?? "-"}</span>
                  <span className="av-caption"> km/jam</span>
                  <span className="we-wind__dir">{windText(current)}</span>
                </p>
              </div>
            </div>

            <dl className="we-metrics">
              <div>
                <dt>Kelembapan</dt>
                <dd className="av-num">{current.hu !== null ? `${current.hu}%` : "-"}</dd>
              </div>
              <div>
                <dt>Curah hujan</dt>
                <dd className="av-num">{current.tp !== null ? `${current.tp} mm` : "-"}</dd>
              </div>
              <div>
                <dt>Jarak pandang</dt>
                <dd>{current.vs_text ?? "-"}</dd>
              </div>
              <div>
                <dt>Tutupan awan</dt>
                <dd className="av-num">{current.tcc !== null ? `${current.tcc}%` : "-"}</dd>
              </div>
            </dl>
          </section>

          {next.length > 0 ? (
            <section className="we-section" aria-labelledby="we-next-title">
              <header className="we-section__head">
                <h2 id="we-next-title" className="av-label">
                  Berikutnya
                </h2>
              </header>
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

      <section className="we-section" aria-labelledby="we-all-title">
        <header className="we-section__head">
          <h2 id="we-all-title" className="av-label">
            Semua slot prakiraan
          </h2>
          <span className="av-caption">{weather.slots.length} slot</span>
        </header>
        {weather.slots.length === 0 ? (
          <p className="av-empty">{loading ? "Memuat prakiraan BMKG" : "Belum ada prakiraan untuk lokasi ini."}</p>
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
                {weather.slots.map((slot, index) => {
                  const r = RISK[assessSlot(slot).level];
                  return (
                    <tr key={slot.datetime ?? slot.local_datetime ?? index}>
                      <td>{fmtSlotDay(slot)}</td>
                      <td className="av-num">{fmtSlotClock(slot)}</td>
                      <td>{slot.weather_desc ?? "-"}</td>
                      <td className="av-num">{slot.t !== null ? `${slot.t}°C` : "-"}</td>
                      <td>{windText(slot)}</td>
                      <td className="av-num">{slot.hu !== null ? `${slot.hu}%` : "-"}</td>
                      <td className="av-num">{slot.tp !== null ? `${slot.tp} mm` : "-"}</td>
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
        {current ? <p className="av-caption">Sumber: BMKG (cuaca.bmkg.go.id) · rilis {fmtAnalysis(current.analysis_date)}</p> : null}
      </section>
    </div>
  );
}
