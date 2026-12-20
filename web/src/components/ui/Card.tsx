import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLElement> {
  title?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** Kartu design system tanpa id judul. Nama tetap Card agar pemakai lama tidak berubah. */
export function Card({ title, meta, actions, children, className = "", ...rest }: CardProps) {
  return (
    <section className={`av-card ${className}`.trim()} {...rest}>
      {title || actions || meta ? (
        <header className="av-card__head">
          <div className="av-card__titles">
            <h2>{title}</h2>
            {meta ? <p className="av-caption">{meta}</p> : null}
          </div>
          {actions}
        </header>
      ) : null}
      {children}
    </section>
  );
}
