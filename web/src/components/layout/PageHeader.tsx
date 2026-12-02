import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export type PageLegendTone = "drone" | "route" | "drop" | "weather" | "ok" | "warn" | "error" | "info";

export interface PageLegendItem {
  label: string;
  tone?: PageLegendTone;
}

interface PageHeaderProps {
  /** Dipertahankan agar kompatibel; tidak lagi ditampilkan. */
  eyebrow?: string;
  title: string;
  description: ReactNode;
  detail?: { label: string; to: string };
  actions?: ReactNode;
  meta?: ReactNode;
  source?: string;
  legend?: PageLegendItem[];
  className?: string;
}

export function PageHeader({ title, description, detail, actions, meta, source, legend, className }: PageHeaderProps) {
  const hasContext = Boolean(source || legend?.length);

  return (
    <header className={`page-head${className ? ` ${className}` : ""}`}>
      <div className="page-heading">
        <h1 className="page-title">{title}</h1>
        <div className="page-sub" title={typeof description === "string" ? description : undefined}>
          {description}
        </div>
      </div>
      <div className="page-actions">
        {detail ? (
          <Link className="btn btn-secondary btn-sm detail-btn" to={detail.to} title={detail.label}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
            </svg>
            <span className="detail-label">Detail</span>
          </Link>
        ) : null}
        {actions}
      </div>
      {meta || hasContext ? (
        <div className="page-meta">
          {meta}
          {hasContext ? (
            <div className="page-context">
              {source ? <span className="page-source">{source}</span> : null}
              {legend?.length ? (
                <div className="page-legend" aria-label="Legenda">
                  {legend.map((item) => (
                    <span key={item.label}>
                      <i className={`legend-mark ${item.tone ?? "drone"}`} aria-hidden />
                      {item.label}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
