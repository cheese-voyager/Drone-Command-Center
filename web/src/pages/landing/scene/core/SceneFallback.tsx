type SceneFallbackProps = {
  label: string;
};

export function SceneFallback({ label }: SceneFallbackProps) {
  return (
    <div className="lp3d-fallback" role="img" aria-label={label}>
      <svg viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="lp3d-fallback-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cfe6f2" />
            <stop offset="100%" stopColor="#edf5df" />
          </linearGradient>
          <radialGradient id="lp3d-fallback-glow" cx="72%" cy="28%" r="62%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="760" fill="url(#lp3d-fallback-bg)" />
        <rect width="1200" height="760" fill="url(#lp3d-fallback-glow)" />
        <g fill="#ffffff" opacity="0.72">
          <ellipse cx="260" cy="130" rx="78" ry="24" />
          <ellipse cx="330" cy="118" rx="58" ry="31" />
          <ellipse cx="390" cy="134" rx="88" ry="22" />
          <ellipse cx="980" cy="92" rx="64" ry="20" />
          <ellipse cx="1040" cy="84" rx="48" ry="26" />
        </g>
        {[80, 150, 220, 290, 360, 430, 500, 570, 640, 710].map((y, index) => (
          <ellipse
            key={y}
            cx={150 + (index % 3) * 330}
            cy={y}
            rx={38 + (index % 4) * 12}
            ry={18 + (index % 2) * 8}
            fill={index % 2 === 0 ? "#a9cbb0" : "#bcd6bf"}
            opacity="0.34"
          />
        ))}
        <path d="M0 560 L210 380 L430 520 L650 330 L900 470 L1200 300" fill="none" stroke="#6f9a70" strokeWidth="96" />
        <path d="M0 560 L210 380 L430 520 L650 330 L900 470 L1200 300" fill="none" stroke="#2f9e5e" strokeOpacity="0.5" strokeWidth="2" />
        <path d="M180 620 C340 540 520 610 700 500 S1020 430 1140 350" fill="none" stroke="#e46b24" strokeWidth="5" strokeDasharray="18 14" />
        {[
          { x: 210, y: 380 },
          { x: 430, y: 520 },
          { x: 650, y: 330 },
          { x: 900, y: 470 },
        ].map((point, index) => (
          <g key={index} transform={`translate(${point.x} ${point.y})`}>
            <circle r="18" fill="#ffffff" stroke="#2a7f97" strokeWidth="2" />
            <circle r="5" fill={index === 2 ? "#e46b24" : "#2f9e5e"} />
            <path d="M18 0H58" stroke="#2a7f97" strokeOpacity="0.65" />
            <rect x="58" y="-14" width="86" height="28" rx="6" fill="#ffffff" stroke="#2a7f97" strokeOpacity="0.45" />
            <text x="68" y="5" fill="#162b23" fontSize="12" fontWeight="700">WP-{index + 1}</text>
          </g>
        ))}
        <g transform="translate(650 250)">
          <ellipse cx="0" cy="118" rx="92" ry="18" fill="#162b23" opacity="0.14" />
          <path d="M-172 -26 H-58 M58 -26 H172 M-172 26 H-58 M58 26 H172" stroke="#e46b24" strokeWidth="10" strokeLinecap="round" />
          <rect x="-66" y="-48" width="132" height="74" rx="24" fill="#e46b24" />
          <rect x="-34" y="-24" width="68" height="20" rx="10" fill="#eaf3e6" />
          <rect x="-18" y="26" width="36" height="24" rx="6" fill="#2f9e5e" />
          {[-170, 170, -170, 170].map((x, index) => (
            <ellipse key={index} cx={x} cy={index < 2 ? -34 : 34} rx="44" ry="9" fill="#2a7f97" opacity="0.4" />
          ))}
        </g>
      </svg>
    </div>
  );
}
