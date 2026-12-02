import { CircleMarker, Tooltip } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import type { BmkgLocation } from "../../api/bmkg";

interface WeatherMarkerProps {
  place: BmkgLocation | null;
}

export function WeatherMarker({ place }: WeatherMarkerProps) {
  if (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)) {
    return null;
  }
  return (
    <CircleMarker
      center={[place.lat, place.lon] as LatLngExpression}
      radius={9}
      pathOptions={{ color: "#6f8279", weight: 2, dashArray: "4 4", fillColor: "#6f8279", fillOpacity: 0.12, className: "av-wxpoint" }}
    >
      <Tooltip direction="top" offset={[0, -8]}>
        Titik prakiraan BMKG · {place.desa}, {place.kecamatan}
      </Tooltip>
    </CircleMarker>
  );
}
