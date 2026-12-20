import type { ExportFormat } from "../../utils/download";

const FORMATS: [ExportFormat, string][] = [
  ["pdf", "PDF"],
  ["excel", "Excel"],
  ["csv", "CSV"],
  ["json", "JSON"],
];

export function ExportButtons({ onExport, disabled }: { onExport: (format: ExportFormat) => void; disabled?: boolean }) {
  return (
    <div className="av-export" role="group" aria-label="Ekspor">
      <span className="av-caption" aria-hidden>
        Ekspor
      </span>
      {FORMATS.map(([format, label]) => (
        <button key={format} type="button" className="av-btn av-btn--secondary av-btn--sm" aria-label={`Ekspor ${label}`} onClick={() => onExport(format)} disabled={disabled}>
          {label}
        </button>
      ))}
    </div>
  );
}
