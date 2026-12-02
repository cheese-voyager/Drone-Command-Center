import { Polyline } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import type { LatLon } from "../../utils/geo";

interface FlightPathProps {
  points: LatLon[];
}

export function FlightPath({ points }: FlightPathProps) {
  const coords: LatLngExpression[] = points
    .filter((p) => p.lat !== undefined && p.lon !== undefined)
    .map((p) => [p.lat, p.lon] as [number, number]);

  if (coords.length < 2) {
    return null;
  }

  // className: warna rute diambil dari token design system (--av-secondary) agar ikut tema.
  return <Polyline positions={coords} pathOptions={{ color: "#2a7f97", weight: 4, opacity: 0.9, className: "av-route" }} />;
}
