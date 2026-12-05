import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import type { DroneStatus, DropRecord } from "../api/droneMqtt";
import { clock, num } from "../lib/format";

const DEFAULT_CENTER: [number, number] = [-6.2, 106.816];

export function DropMap({ status, drops }: { status: DroneStatus | null; drops: DropRecord[] }) {
  const [follow, setFollow] = useState(true);
  const drone =
    status?.lat != null && status.lon != null ? ([status.lat, status.lon] as [number, number]) : null;
  const plotted = useMemo(
    () => drops.filter((d) => d.lat != null && d.lon != null),
    [drops],
  );
  const center = drone ?? (plotted[0] ? [plotted[0].lat!, plotted[0].lon!] : DEFAULT_CENTER);

  return (
    <section className="panel map-panel">
      <header className="panel-head">
        <h2>Peta</h2>
        <label className="follow">
          <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
          Ikuti drone
        </label>
      </header>
      <div className="map-frame">
        <MapContainer center={center} zoom={drone ? 17 : 12} scrollWheelZoom className="map">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Follow position={drone} enabled={follow} />
          {drone && (
            <CircleMarker
              center={drone}
              radius={9}
              pathOptions={{ color: "#f4f7f2", weight: 2, fillColor: "#e23d3d", fillOpacity: 1 }}
            >
              <Popup>
                Drone
                <br />
                {num(status?.alt, 1, "m")} · {num(status?.speed, 1, "m/s")}
              </Popup>
            </CircleMarker>
          )}
          {plotted.map((d) => (
            <CircleMarker
              key={d.time}
              center={[d.lat!, d.lon!]}
              radius={6}
              pathOptions={{ color: "#8a5a12", weight: 1, fillColor: "#e2b15a", fillOpacity: 0.95 }}
            >
              <Popup>
                {clock(d.time)}
                <br />
                thrust {d.thrust}% · {d.duration} dtk
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
        {!drone && <p className="map-hint">GPS belum punya koordinat. Peta menunggu posisi.</p>}
      </div>
      <ol className="drop-list">
        {drops.length === 0 && <li className="empty">Belum ada titik drop</li>}
        {[...drops].reverse().slice(0, 8).map((d) => (
          <li key={d.time}>
            <span>{clock(d.time)}</span>
            <span>
              {d.lat == null || d.lon == null
                ? "tanpa GPS"
                : `${d.lat.toFixed(5)}, ${d.lon.toFixed(5)}`}
            </span>
            <span>
              {d.thrust}% · {d.duration}s
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Follow({ position, enabled }: { position: [number, number] | null; enabled: boolean }) {
  const map = useMap();
  const lat = position?.[0];
  const lon = position?.[1];
  useEffect(() => {
    if (!enabled || lat == null || lon == null) return;
    map.panTo([lat, lon], { animate: true });
  }, [enabled, lat, lon, map]);
  return null;
}
