import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLElement> {
  title?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** Panel terbuka design system: judul label, garis atas, tanpa kotak. Nama tetap Card agar pemakai lama tidak berubah. */
export function Card({ title, meta, actions, children, className = "", ...rest }: CardProps) {
  return (
    <section className={`av-panel ${className}`.trim()} {...rest}>
      {title || actions || meta ? (
        <header className="av-panel__head">
          <h2 className="av-panel__title av-label">{title}</h2>
          {meta ? <span className="av-panel__meta av-caption">{meta}</span> : null}
          {actions}
        </header>
      ) : null}
      <div className="av-panel__body">{children}</div>
    </section>
  );
}
