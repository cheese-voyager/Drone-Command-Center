const GPS_FIX = [
  "Tidak ada GPS",
  "Tidak ada fix",
  "2D fix",
  "3D fix",
  "DGPS",
  "RTK float",
  "RTK fixed",
];

export function num(value: number | null | undefined, digits = 1, unit = ""): string {
  if (value == null || Number.isNaN(value)) return "—";
  const text = Number.isInteger(value) && digits === 0 ? String(value) : value.toFixed(digits);
  return unit ? `${text} ${unit}` : text;
}

export function gpsFixLabel(fix: number | null): string {
  if (fix == null) return "—";
  return GPS_FIX[fix] ?? `Fix ${fix}`;
}

export function clock(unix: number): string {
  const ms = unix > 1e12 ? unix : unix * 1000;
  return new Date(ms).toLocaleString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "short",
  });
}
