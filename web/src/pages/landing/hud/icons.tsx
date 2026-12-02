export type IconName = "overview" | "mission" | "assets" | "control" | "legend" | "close" | "chevronLeft" | "chevronRight";

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  if (name === "overview") {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (name === "mission") {
    return (
      <svg {...common}>
        <circle cx="5" cy="19" r="2" />
        <circle cx="19" cy="5" r="2" />
        <path d="M7 18c4-1 3-6 6-7 2-.7 3.5-2.5 4.2-4.4" />
        <path d="M14 6h5v5" />
      </svg>
    );
  }
  if (name === "assets") {
    return (
      <svg {...common}>
        <circle cx="8" cy="8" r="3" />
        <path d="M3 19c0-3 2.2-5 5-5s5 2 5 5" />
        <circle cx="17" cy="9" r="2.4" />
        <path d="M15 14h4.2c1.6 0 2.8 1.3 2.8 2.9V19" />
      </svg>
    );
  }
  if (name === "control") {
    return (
      <svg {...common}>
        <path d="M4 7h16M4 12h16M4 17h16" />
        <circle cx="9" cy="7" r="2" fill="currentColor" stroke="none" />
        <circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" />
        <circle cx="8" cy="17" r="2" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (name === "legend") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7.5v.2" />
      </svg>
    );
  }
  if (name === "chevronLeft") {
    return (
      <svg {...common}>
        <path d="m15 18-6-6 6-6" />
      </svg>
    );
  }
  if (name === "chevronRight") {
    return (
      <svg {...common}>
        <path d="m9 18 6-6-6-6" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}
