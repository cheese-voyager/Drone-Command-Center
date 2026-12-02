import type { WeatherState } from "../../hooks/useWeather";
import { assessSlot, fmtAnalysis, fmtSlotClock, pickCurrentSlot, upcomingSlots, windText } from "../../utils/weather";
import { StatusIndicator } from "../av/StatusIndicator";

/**
 * Ringkasan cuaca BMKG bergaya design system: kondisi sekarang, metrik, penilaian
 * risiko terbang, dan (opsional) slot berikutnya. Header dan tombol muat ulang
 * disusun oleh halaman pemakai.
 */
export function WeatherBrief({ weather, slots = 0, compact = false }: { weather: WeatherState; slots?: number; compact?: boolean }) {
  const current = pickCurrentSlot(weather.slots);
  const place = weather.location;
  const loading = weather.status === "loading" || weather.status === "idle";

  if (weather.status === "error") return <p className="av-field__error">{weather.error}</p>;
  if (!current || !place) return <p className="av-empty">{loading ? "Memuat prakiraan BMKG" : "Belum ada prakiraan untuk lokasi ini."}</p>;

  const risk = assessSlot(current);
  const next = slots > 0 ? upcomingSlots(weather.slots, slots) : [];

  return (
    <div className={`av-wx${compact ? " av-wx--compact" : ""}`}>
      <div className="av-wx__now">
        {current.image ? <img src={current.image} alt="" width={compact ? 32 : 44} height={compact ? 32 : 44} /> : null}
        <p className="av-wx__temp">
          <span className="av-num">{current.t ?? "-"}</span>
          <span className="av-caption">°C</span>
        </p>
        <div>
          <p className={compact ? "av-wx__desc" : "av-title"}>{current.weather_desc ?? "-"}</p>
          <p className="av-caption">
            {place.desa}, {place.kecamatan} · {fmtSlotClock(current)} WIB
          </p>
        </div>
      </div>
      <dl className="av-wx__pairs">
        <div>
          <dt>Angin</dt>
          <dd>{windText(current)}</dd>
        </div>
        <div>
          <dt>Kelembapan</dt>
          <dd className="av-num">{current.hu !== null ? `${current.hu}%` : "-"}</dd>
        </div>
        <div>
          <dt>Hujan</dt>
          <dd className="av-num">{current.tp !== null ? `${current.tp} mm` : "-"}</dd>
        </div>
        <div>
          <dt>Jarak pandang</dt>
          <dd>{current.vs_text ?? "-"}</dd>
        </div>
      </dl>
      <StatusIndicator
        tone={risk.level === "ok" ? "ok" : risk.level === "warn" ? "warn" : "danger"}
        label={risk.level === "ok" ? "Aman untuk terbang" : `${risk.level === "bad" ? "Tidak disarankan terbang" : "Perlu waspada"}: ${risk.reasons.join(", ")}`}
      />
      {next.length > 0 ? (
        <ol className="av-wx__slots" aria-label="Prakiraan berikutnya">
          {next.map((slot, index) => (
            <li key={slot.datetime ?? slot.local_datetime ?? index} title={slot.weather_desc ?? undefined}>
              <span className="av-caption av-num">{fmtSlotClock(slot)}</span>
              {slot.image ? <img src={slot.image} alt={slot.weather_desc ?? ""} width={28} height={28} /> : null}
              <span className="av-num">{slot.t !== null ? `${slot.t}°` : "-"}</span>
            </li>
          ))}
        </ol>
      ) : null}
      <p className="av-caption">Sumber: BMKG · rilis {fmtAnalysis(current.analysis_date)}</p>
    </div>
  );
}
