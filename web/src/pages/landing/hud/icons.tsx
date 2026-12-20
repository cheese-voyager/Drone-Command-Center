export type IconName =
  | "overview"
  | "mission"
  | "assets"
  | "contact"
  | "close"
  | "chevronLeft"
  | "chevronRight"
  | "info"
  | "day"
  | "sunset"
  | "night"
  | "instagram"
  | "whatsapp"
  | "linkedin"
  | "globe"
  | "github"
  | "mail"
  | "mapPin"
  | "cad"
  | "assembly"
  | "sensor"
  | "wrench"
  | "design"
  | "print"
  | "code"
  | "telemetry"
  | "dashboard"
  | "database"
  | "server"
  | "research"
  | "missionPlan"
  | "lead"
  | "monitor"
  | "diagnostic"
  | "calibration";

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
  if (name === "contact") {
    return (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M4 7l8 6 8-6" />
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
  if (name === "info") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 10v6M12 7.5v.2" />
      </svg>
    );
  }
  if (name === "day") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.5 1.5M17.6 17.6l1.5 1.5M2 12h2M20 12h2M4.9 19.1l1.5-1.5M17.6 6.4l1.5-1.5" />
      </svg>
    );
  }
  if (name === "sunset") {
    return (
      <svg {...common}>
        <path d="M4 17h16M6 20h12" />
        <path d="M7 15a5 5 0 0 1 10 0" />
        <path d="M12 3v2M4.6 6.6 6 8M19.4 6.6 18 8" />
      </svg>
    );
  }
  if (name === "night") {
    return (
      <svg {...common}>
        <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />
        <path d="M17 4v3M15.5 5.5h3" />
      </svg>
    );
  }
  if (name === "instagram") {
    return (
      <svg {...common}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (name === "whatsapp") {
    return (
      <svg {...common}>
        <path d="M20 11.5a8 8 0 0 1-11.9 7L4 20l1.6-4A8 8 0 1 1 20 11.5Z" />
        <path d="M9.2 8.8c.2-.4.4-.4.6-.4h.5c.1 0 .3 0 .4.3l.7 1.7c.1.2.1.4 0 .5l-.3.4c-.1.1-.2.3-.1.4.2.4.6.9 1 1.3.5.4 1 .7 1.5.9.2.1.3 0 .4-.1l.5-.6c.1-.2.3-.2.5-.1l1.6.8c.2.1.3.2.3.4v.5c0 .3-.2.7-.5.9-.4.3-1 .4-1.7.3-1.5-.2-3.2-1.2-4.4-2.8-1-1.3-1.4-2.6-1.2-3.6 0-.4.1-.7.2-.8Z" />
      </svg>
    );
  }
  if (name === "linkedin") {
    return (
      <svg {...common}>
        <path d="M6.5 9.5v8M6.5 6.5v.2M10 17.5v-4.7c0-1 .8-1.8 1.8-1.8s1.7.8 1.7 1.8v4.7M10 9.5v8" />
        <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
      </svg>
    );
  }
  if (name === "globe") {
    return (
      <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M3.5 12h17M12 3c2.5 2.7 4 5.8 4 9s-1.5 6.3-4 9c-2.5-2.7-4-5.8-4-9s1.5-6.3 4-9Z" /></svg>
    );
  }
  if (name === "github") {
    return (
      <svg {...common}><path d="M9 19c-4 1-4-2-6-2m12 4v-3.9c0-1.1.1-1.6-.5-2.2 2.8-.3 5.7-1.4 5.7-6.1 0-1.3-.5-2.4-1.3-3.3.4-1 .4-2.2-.1-3.2 0 0-1.1-.3-3.5 1.3a12 12 0 0 0-6.4 0C6.5 2 5.4 2.3 5.4 2.3c-.5 1-.5 2.2-.1 3.2A4.8 4.8 0 0 0 4 8.8c0 4.7 2.9 5.8 5.7 6.1-.4.4-.6.9-.6 1.8V21" /></svg>
    );
  }
  if (name === "mail") {
    return (
      <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
    );
  }
  if (name === "mapPin") {
    return (
      <svg {...common}><path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></svg>
    );
  }
  if (name === "cad") {
    return (
      <svg {...common}><path d="M4 7h16M4 17h16M7 4v16M17 4v16" /><rect x="9" y="9" width="6" height="6" rx="1" /></svg>
    );
  }
  if (name === "assembly") {
    return (
      <svg {...common}><path d="M14.7 6.3a4 4 0 0 0-5.66 5.66L4 17l3 3 5.04-5.04a4 4 0 0 0 5.66-5.66l-3 3-2.7-2.7Z" /></svg>
    );
  }
  if (name === "sensor") {
    return (
      <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8" /></svg>
    );
  }
  if (name === "wrench") {
    return (
      <svg {...common}><path d="M14.5 5.5a3.5 3.5 0 0 0-4.8 4.8L4 16l4 4 5.7-5.7a3.5 3.5 0 0 0 4.8-4.8l-2.5 2.5-2-2Z" /></svg>
    );
  }
  if (name === "design") {
    return (
      <svg {...common}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
    );
  }
  if (name === "print") {
    return (
      <svg {...common}><path d="M7 8V4h10v4M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="7" y="14" width="10" height="6" rx="1" /></svg>
    );
  }
  if (name === "code") {
    return (
      <svg {...common}><path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16" /></svg>
    );
  }
  if (name === "telemetry") {
    return (
      <svg {...common}><path d="M4 19h16M6 17V9M12 17V5M18 17v-7" /></svg>
    );
  }
  if (name === "dashboard") {
    return (
      <svg {...common}><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="5" rx="1.5" /><rect x="13" y="10" width="8" height="11" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /></svg>
    );
  }
  if (name === "database") {
    return (
      <svg {...common}><ellipse cx="12" cy="5" rx="7" ry="3" /><path d="M5 5v14c0 1.7 3.1 3 7 3s7-1.3 7-3V5" /><path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" /></svg>
    );
  }
  if (name === "server") {
    return (
      <svg {...common}><rect x="3" y="4" width="18" height="6" rx="2" /><rect x="3" y="14" width="18" height="6" rx="2" /><path d="M7 7h.01M7 17h.01" /></svg>
    );
  }
  if (name === "research") {
    return (
      <svg {...common}><circle cx="11" cy="11" r="6" /><path d="m20 20-3.5-3.5M11 8v6M8 11h6" /></svg>
    );
  }
  if (name === "missionPlan") {
    return (
      <svg {...common}><path d="M3 6h18M3 12h18M3 18h18" /><circle cx="8" cy="6" r="1.5" fill="currentColor" stroke="none" /><circle cx="16" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="11" cy="18" r="1.5" fill="currentColor" stroke="none" /></svg>
    );
  }
  if (name === "lead") {
    return (
      <svg {...common}><path d="M12 2 4 6v6c0 5 3.4 7.4 8 10 4.6-2.6 8-5 8-10V6Z" /><path d="m9 12 2 2 4-4" /></svg>
    );
  }
  if (name === "monitor") {
    return (
      <svg {...common}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>
    );
  }
  if (name === "diagnostic") {
    return (
      <svg {...common}><path d="M4 14h4l2-5 4 10 2-5h4" /><rect x="3" y="3" width="18" height="18" rx="3" /></svg>
    );
  }
  if (name === "calibration") {
    return (
      <svg {...common}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.5" /><path d="M12 4v2M12 18v2M4 12h2M18 12h2" /></svg>
    );
  }
  return (
    <svg {...common}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}
