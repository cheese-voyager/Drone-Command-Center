import { Insight } from "../components/av/Insight";
import { SeedLoadForm } from "../components/seed/SeedLoadForm";
import { DetailLink } from "../components/detail/DetailLink";
import { LazyDroneViewer } from "../components/drone3d/LazyDroneViewer";
import { SEED_SLOT_COUNT } from "../components/drone3d/constants";
import { useDroneStore } from "../store/droneStore";
import { exportSeedExcel, exportSeedPdf } from "../utils/reports";
import { fmtInt, fmtNumber } from "../utils/format";
import { seedRatio } from "./overview/overviewText";
import { interpretSeed } from "../utils/interpret";
import "../styles/pages/seed.css";

const SEED_PARTS = ["seedMagazine", "rotaryChamber", "seedBalls"] as const;

export function SeedPage() {
  const status = useDroneStore((state) => state.status);
  const history = useDroneStore((state) => state.history);
  const seed = status?.seed;
  const ratio = seedRatio(seed);
  const loaded = seed?.loaded ?? 0;
  const droppedShare = seed && loaded > 0 ? Math.min(1, Math.max(0, seed.dropped / loaded)) : 0;

  return (
    <div className="sd">
      <header className="sd-head">
        <div className="sd-head__title">
          <h1 className="av-heading">Benih</h1>
        </div>
        <div className="sd-head__actions">
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportSeedPdf(seed, history)}>
            Ekspor PDF
          </button>
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportSeedExcel(seed, history)}>
            Ekspor Excel
          </button>
          <DetailLink to="/detail/benih" label="Buka detail benih" />
        </div>
      </header>

      <section className="sd-figures" aria-labelledby="sd-count-title">
        <h2 id="sd-count-title" className="av-label">
          Jumlah
        </h2>
        <p className="sd-remaining">
          <span className="av-num">{fmtInt(seed?.remaining)}</span>
          <span className="sd-remaining__unit">{seed ? "benih tersisa" : "data tidak tersedia"}</span>
        </p>
        <dl className="sd-counts">
          <div>
            <dt>Dimuat</dt>
            <dd className="av-num">{fmtInt(seed?.loaded)}</dd>
          </div>
          <div>
            <dt>Ditebar</dt>
            <dd className="av-num">{fmtInt(seed?.dropped)}</dd>
          </div>
          <div>
            <dt>Sisa</dt>
            <dd className="av-num">{ratio === null ? "-" : `${fmtNumber(ratio * 100, 0)}%`}</dd>
          </div>
        </dl>

        <div className="sd-capacity">
          <div className="sd-capacity__bar" role="img" aria-label={ratio === null ? "Kapasitas belum diketahui" : `${fmtNumber(ratio * 100, 0)} persen dari muatan tersisa`}>
            <span className="sd-capacity__dropped" style={{ width: `${droppedShare * 100}%` }} />
            <span className="sd-capacity__left" style={{ width: `${(ratio ?? 0) * 100}%` }} />
          </div>
          <ul className="sd-capacity__legend">
            <li>
              <i className="sd-swatch sd-swatch--dropped" aria-hidden /> Ditebar
            </li>
            <li>
              <i className="sd-swatch sd-swatch--left" aria-hidden /> Tersisa
            </li>
          </ul>
        </div>
        <Insight insight={interpretSeed(seed)} />
        <p className="av-caption">Estimasi backend dari jumlah drop, bukan sensor magazine.</p>
      </section>

      <section className="sd-model" data-state={status ? "live" : "offline"} aria-labelledby="sd-model-title">
        <h2 id="sd-model-title" className="av-label">
          Magazine dan rotary chamber
        </h2>
        <div className="sd-model__view">
          <LazyDroneViewer mode="seed-transparent" focusParts={[...SEED_PARTS]} seedFill={status ? ratio : null} />
        </div>
        <p className="av-caption">
          Ilustrasi: {SEED_SLOT_COUNT} slot mengikuti rasio sisa, bukan posisi benih.
        </p>
      </section>

      <section className="sd-load" aria-labelledby="sd-load-title">
        <h2 id="sd-load-title" className="av-label">
          Muat benih
        </h2>
        <SeedLoadForm />
      </section>
    </div>
  );
}
