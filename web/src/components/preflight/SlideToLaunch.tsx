import { useEffect, useId, useRef, useState } from "react";

/** Ambang yang sama dengan Mobile: lepas di bawah 92% mengembalikan slider ke awal. */
const LAUNCH_AT = 92;
const THUMB_PX = 56;

/**
 * Geser untuk memulai, di atas input range bawaan sehingga mouse, sentuhan, dan tombol panah berfungsi.
 * Aksi berjalan saat dilepas di ujung, bukan saat melewatinya.
 */
export function SlideToLaunch({ disabled, label, hint, onLaunch }: { disabled: boolean; label: string; hint: string; onLaunch: () => void }) {
  const [value, setValue] = useState(0);
  // Klik di tengah rel membuat range melompat; hanya geseran yang dimulai dari pegangan yang dihitung.
  const ignore = useRef(false);
  const id = useId();

  useEffect(() => {
    if (disabled) setValue(0);
  }, [disabled]);

  const release = (snapBack: boolean) => {
    if (value >= LAUNCH_AT) onLaunch();
    else if (snapBack) setValue(0);
    ignore.current = false;
  };

  return (
    <div className="pf-slide" data-disabled={disabled || undefined}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        value={value}
        disabled={disabled}
        aria-describedby={`${id}-hint`}
        aria-valuetext={`${value}%`}
        style={{ backgroundSize: `${value}% 100%` }}
        onPointerDown={(e) => {
          ignore.current = e.clientX - e.currentTarget.getBoundingClientRect().left > THUMB_PX;
          // Pelepasan di luar slider tetap harus sampai ke sini.
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onChange={(e) => {
          if (!ignore.current) setValue(Number(e.target.value));
        }}
        onPointerUp={() => release(true)}
        onPointerCancel={() => {
          setValue(0);
          ignore.current = false;
        }}
        onKeyUp={() => release(false)}
        onBlur={() => setValue(0)}
      />
      <p id={`${id}-hint`} className="av-caption">
        {hint}
      </p>
    </div>
  );
}
