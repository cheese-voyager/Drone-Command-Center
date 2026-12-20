/** Pergeseran cakrawala per derajat pitch (satuan viewBox), dibatasi agar garis tetap di dalam lingkaran. */
const PITCH_SCALE = 0.6;
const PITCH_LIMIT = 30;

/**
 * Cakrawala buatan kecil: garis miring berlawanan roll, turun saat hidung naik. Pelengkap angka di sampingnya.
 * Tanpa telemetri hanya bingkai kosong, tidak digambar seolah drone datar.
 */
export function AttitudeDial({ pitch, roll }: { pitch: number | null; roll: number | null }) {
  const known = pitch !== null && roll !== null;
  const shift = known ? Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch)) * PITCH_SCALE : 0;
  return (
    <svg className="ov-dial" viewBox="0 0 64 64" data-empty={!known || undefined} aria-hidden>
      <clipPath id="ov-dial-clip">
        <circle cx="32" cy="32" r="29" />
      </clipPath>
      {known ? (
        <g clipPath="url(#ov-dial-clip)">
          <g transform={`rotate(${-roll} 32 32) translate(0 ${shift})`}>
            <rect className="ov-dial__ground" x="-32" y="32" width="128" height="96" />
            <path className="ov-dial__horizon" d="M-32 32H96" />
            <path className="ov-dial__ladder" d="M26 20h12M26 44h12" />
          </g>
        </g>
      ) : null}
      <circle className="ov-dial__rim" cx="32" cy="32" r="29" />
      {known ? <path className="ov-dial__craft" d="M14 32h11l7 5 7-5h11" /> : null}
    </svg>
  );
}
