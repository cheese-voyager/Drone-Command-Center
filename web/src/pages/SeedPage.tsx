import { CardHead } from "../components/av/CardHead";
import { Insight } from "../components/av/Insight";
import { MetricGrid } from "../components/av/MetricGrid";
import { LineChart } from "../components/charts/LineChart";
import { DropPointTable } from "../components/map/RouteTables";
import { SeedLoadForm } from "../components/seed/SeedLoadForm";
import { LazyDroneViewer } from "../components/drone3d/LazyDroneViewer";
import { SEED_SLOT_COUNT } from "../components/drone3d/constants";
import { useDropHistory } from "../hooks/useDropHistory";
import { DropperTabs } from "./DropperTabs";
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
  const drops = useDropHistory(useDroneStore((state) => state.lastDrop));
  const seed = status?.seed;
  const ratio = seedRatio(seed);
  const loaded = seed?.loaded ?? 0;
  const droppedShare = seed && loaded > 0 ? Math.min(1, Math.max(0, seed.dropped / loaded)) : 0;

  return (
    <div className="av-page sd">
      <header className="av-pagehead">
        <div className="av-pagehead__title">
          <h1 className="av-heading">Benih</h1>
          <DropperTabs />
        </div>
        <div className="av-pagehead__actions">
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportSeedPdf(seed, history)}>
            Ekspor PDF
          </button>
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportSeedExcel(seed, history)}>
            Ekspor Excel
          </button>
        </div>
      </header>

      <section className="av-card sd-figures" aria-labelledby="sd-count-title">
        <CardHead id="sd-count-title" title="Inventori benih" sub="Estimasi backend dari jumlah drop, bukan sensor magazine." />
        <p className="sd-remaining">
          <span className="av-num">{fmtInt(seed?.remaining)}</span>
          <span className="sd-remaining__unit">{seed ? "benih tersisa" : "data tidak tersedia"}</span>
        </p>
        <MetricGrid
          items={[
            { label: "Dimuat", value: seed?.loaded, digits: 0 },
            { label: "Ditebar", value: seed?.dropped, digits: 0 },
            { label: "Sisa", value: ratio === null ? null : ratio * 100, unit: "%", digits: 0 },
          ]}
        />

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
      </section>

      <section className="av-card sd-model" data-state={status ? "live" : "offline"} aria-labelledby="sd-model-title">
        <CardHead id="sd-model-title" title="Magazine dan rotary chamber" sub={`Ilustrasi: ${SEED_SLOT_COUNT} slot mengikuti rasio sisa, bukan posisi benih.`} />
        <div className="sd-model__view">
          <LazyDroneViewer mode="seed-transparent" focusParts={[...SEED_PARTS]} seedFill={status ? ratio : null} />
        </div>
      </section>

      <section className="av-card sd-load" aria-labelledby="sd-load-title">
        <CardHead id="sd-load-title" title="Muat benih" />
        <SeedLoadForm />
      </section>

      <section className="av-card sd-trend" aria-labelledby="sd-trend-title">
        <CardHead id="sd-trend-title" title="Sisa benih sesi ini" />
        <LineChart
          series={[{ label: "Sisa benih", color: "var(--av-chart-1)", values: history.map((sample) => sample.seed_remaining) }]}
          labels={history.map((sample) => new Date(sample.time).toLocaleTimeString("id-ID", { hour12: false }))}
          height="100%"
          format={(value) => value.toFixed(0)}
        />
      </section>

      <section className="av-card sd-drops" aria-labelledby="sd-drops-title">
        <CardHead id="sd-drops-title" title="Riwayat drop" />
        <DropPointTable drops={drops} size={4} />
      </section>
    </div>
  );
}
