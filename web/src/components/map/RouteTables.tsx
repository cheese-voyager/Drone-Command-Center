import { PagedTable } from "../ui/PagedTable";
import type { DropRecord } from "../../types";
import type { FlightPathPoint } from "../../utils/flight";
import { fmtClock, fmtNumber } from "../../utils/format";

/** Nomor titik sama dengan kolom No di ekspor; sumbernya daftar titik yang sama dengan peta dan grafik. */
export function RouteTable({ points, size = 5 }: { points: FlightPathPoint[]; size?: number }) {
  return (
    <PagedTable
      size={size}
      noun="titik rute"
      empty="Belum ada titik rute. Titik muncul saat telemetri GPS masuk."
      head={["No", "Waktu", "Latitude", "Longitude", "Ketinggian", "Kecepatan"]}
      rows={points.map((p, i) => [
        String(i + 1),
        fmtClock(p.time / 1000),
        p.lat.toFixed(6),
        p.lon.toFixed(6),
        p.alt === null ? "-" : `${fmtNumber(p.alt)} m`,
        p.speed === null ? "-" : `${fmtNumber(p.speed)} m/s`,
      ])}
    />
  );
}

export function DropPointTable({ drops, size = 5 }: { drops: DropRecord[]; size?: number }) {
  return (
    <PagedTable
      size={size}
      noun="titik drop"
      empty="Belum ada titik drop."
      head={["No", "Waktu", "Latitude", "Longitude", "Thrust", "Durasi"]}
      rows={drops.map((d, i) => [
        String(i + 1),
        fmtClock(d.time),
        d.lat === null ? "-" : d.lat.toFixed(6),
        d.lon === null ? "-" : d.lon.toFixed(6),
        `${fmtNumber(d.thrust, 0)}%`,
        `${fmtNumber(d.duration)} s`,
      ])}
    />
  );
}
