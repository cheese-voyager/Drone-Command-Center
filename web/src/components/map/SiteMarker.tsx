import { CircleMarker, Tooltip } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import type { LatLon } from "../../utils/geo";

interface SiteMarkerProps {
  site: LatLon;
  label: string;
}

export function SiteMarker({ site, label }: SiteMarkerProps) {
  return (
    <CircleMarker
      center={[site.lat, site.lon] as LatLngExpression}
      radius={8}
      pathOptions={{ color: "#2a7f97", weight: 2, fillColor: "#2a7f97", fillOpacity: 0.2, className: "av-site" }}
    >
      <Tooltip direction="top" offset={[0, -8]}>
        {label} - {site.lat.toFixed(6)}, {site.lon.toFixed(6)}
      </Tooltip>
    </CircleMarker>
  );
}
