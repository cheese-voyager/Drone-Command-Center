/** Sakelar Camera Marker. Kenopnya drone kecil: melek saat ON, tidur saat OFF. */
export function MarkerToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <section className="av-card vp-toggle">
      <div>
        <strong id="vp-marker-label">Camera Marker</strong>
        <span>{on ? "Tampil di video" : "Disembunyikan"}</span>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-labelledby="vp-marker-label" onClick={() => onChange(!on)}>
        <em aria-hidden="true">{on ? "ON" : "OFF"}</em>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="20" fill="#fff" />
          <g stroke="#24332b" strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M12 17 8 12M28 17l4-5M3 12h10M27 12h10" />
            <rect x="9" y="16" width="22" height="16" rx="8" fill="#d9f5cc" />
            {on ? <path d="M15.5 22v1.5M24.5 22v1.5" strokeWidth="3" /> : <path d="M13.5 23h4M22.5 23h4" />}
            <path d={on ? "M17 27q3 2.5 6 0" : "M18.5 28h3"} />
          </g>
        </svg>
      </button>
    </section>
  );
}
