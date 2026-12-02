import { useId, type ReactNode } from "react";

interface SectionProps {
  title: string;
  /** Level heading mengikuti posisi di halaman agar tidak ada level yang terlompati. */
  level?: 2 | 3;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Wilayah informasi tanpa kotak: dipisah garis, bukan kartu. */
export function Section({ title, level = 2, actions, className, children }: SectionProps) {
  const id = useId();
  const Heading = level === 2 ? "h2" : "h3";

  return (
    <section className={`av-section${className ? ` ${className}` : ""}`} aria-labelledby={id}>
      <header className="av-section__head">
        <Heading id={id} className="av-section__title av-label">
          {title}
        </Heading>
        {actions}
      </header>
      {children}
    </section>
  );
}
