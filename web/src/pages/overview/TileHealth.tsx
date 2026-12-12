import { useEffect } from "react";
import { useMap } from "react-leaflet";
import { TileLayer, type LeafletEventHandlerFnMap } from "leaflet";

export type TileState = "loading" | "ok" | "failed";

/**
 * Melaporkan apakah tile peta dasar termuat untuk tampilan sekarang. Dipasang sebagai anak DroneMap.
 * Gagal berarti ada tile yang error dan tidak satu pun termuat sejak tampilan terakhir mulai dimuat.
 */
export function TileHealth({ onChange }: { onChange: (state: TileState) => void }) {
  const map = useMap();

  useEffect(() => {
    const layers: TileLayer[] = [];
    map.eachLayer((layer) => {
      if (layer instanceof TileLayer) layers.push(layer);
    });
    let loaded = 0;
    let failed = 0;
    const report = () => onChange(loaded > 0 ? "ok" : failed > 0 ? "failed" : "loading");
    const handlers: LeafletEventHandlerFnMap = {
      loading: () => {
        loaded = 0;
        failed = 0;
      },
      tileload: () => {
        loaded += 1;
        report();
      },
      tileerror: () => {
        failed += 1;
        report();
      },
    };
    layers.forEach((layer) => layer.on(handlers));
    return () => layers.forEach((layer) => layer.off(handlers));
  }, [map, onChange]);

  return null;
}
