import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { useLive } from "../app/live";
import { Banner, Meter, Panel, Stat, Stats } from "../components/ui/kit";
import { clock, gpsFixLabel, num } from "../lib/format";

const FALLBACK: [number, number] = [-6.9175, 107.6191];

const droneIcon = (yaw: number) =>
  L.divIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<div style="width:34px;height:34px;transform:rotate(${yaw}deg)"><svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#fff" stroke="#0e9384" stroke-width="2.5"/><path d="M17 6l7 17-7-4-7 4z" fill="#0e9384"/></svg></div>`,
  });

function Follow({ pos, on }: { pos: [number, number] | null; on: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (pos && on) map.panTo(pos, { animate: true, duration: 0.4 });
  }, [pos, on, map]);
  return null;
}

export default function MapPage() {
  const { status: s, trail, drops } = useLive();
  const [follow, setFollow] = useState(true);
  const pos: [number, number] | null = s?.lat != null && s.lon != null ? [s.lat, s.lon] : null;
  const plotted = drops.filter((d) => d.lat != null && d.lon != null);
  const fix = s?.gps_fix ?? null;
  const fixTone = fix == null ? "var(--ink-3)" : fix >= 3 ? "var(--ok)" : "var(--warn)";
  const sats = s?.satellites ?? null;

  return (
    <div className="stack">
      {s && pos == null && (
        <Banner tone="warn">
          Belum ada posisi. GPS menunjukkan <b>{gpsFixLabel(fix)}</b>. Bawa drone ke area terbuka dan tunggu fix 3D.
        </Banner>
      )}
      <div className="grid cols-3" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr) minmax(0,1.3fr)" }}>
        <Panel title="Kualitas GPS" hue="gps">
          <div className="hero-num" style={{ fontSize: 40, color: fixTone }}>{gpsFixLabel(fix)}</div>
          <div style={{ margin: "14px 0 6px" }}>
            <Meter value={sats == null ? null : Math.min(100, (sats / 14) * 100)} hue={fixTone} />
          </div>
          <p className="note">{sats == null ? "Jumlah satelit belum diketahui" : `${sats} satelit terlihat`}</p>
        </Panel>
        <Panel title="Posisi" hue="gps">
          <Stats>
            <Stat label="Lintang" value={num(s?.lat, 6)} unit="°" />
            <Stat label="Bujur" value={num(s?.lon, 6)} unit="°" />
          </Stats>
        </Panel>
        <Panel title="Gerak" hue="gps">
          <Stats>
            <Stat label="Ketinggian" value={num(s?.alt, 1)} unit="m" />
            <Stat label="Kecepatan" value={num(s?.speed, 1)} unit="m/s" />
            <Stat label="Titik drop" value={String(plotted.length)} />
          </Stats>
        </Panel>
      </div>

      <Panel title="Peta" hue="gps" tag={
        <label className="check" style={{ fontSize: 13.5 }}>
          <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
          Ikuti drone
        </label>
      }>
        <div className="map-box">
          <MapContainer center={pos ?? (plotted[0] ? [plotted[0].lat!, plotted[0].lon!] : FALLBACK)} zoom={pos ? 18 : 15} scrollWheelZoom style={{ height: "100%" }}>
            <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
            <Follow pos={pos} on={follow} />
            {trail.length > 1 && <Polyline positions={trail} pathOptions={{ color: "#0e9384", weight: 3, opacity: 0.85 }} />}
            {plotted.map((d) => (
              <CircleMarker key={d.time} center={[d.lat!, d.lon!]} radius={7} pathOptions={{ color: "#2f6b14", weight: 2, fillColor: "#4c9a2a", fillOpacity: 0.95 }}>
                <Popup>
                  Drop {clock(d.time)}
                  <br />
                  thrust {d.thrust}% · {d.duration} dtk
                </Popup>
              </CircleMarker>
            ))}
            {pos && (
              <Marker position={pos} icon={droneIcon(s?.yaw ?? 0)}>
                <Popup>
                  Drone · {num(s?.alt, 1, "m")} · {num(s?.speed, 1, "m/s")}
                </Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
        <p className="note" style={{ marginTop: 10 }}>
          Jejak biru-hijau adalah jalur terbang sejak halaman dibuka. Titik hijau tua adalah lokasi drop benih. Kalau drone dipakai tanpa internet, ubin peta OpenStreetMap tidak termuat, tapi jejak dan titik tetap tergambar di atas kisi.
        </p>
      </Panel>
    </div>
  );
}
