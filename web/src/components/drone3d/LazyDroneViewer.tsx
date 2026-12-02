import { lazy, Suspense } from "react";
import type { DroneViewerProps } from "./DroneViewer";

const DroneViewer = lazy(() => import("./DroneViewer").then((m) => ({ default: m.DroneViewer })));

/** DroneViewer yang dimuat terpisah supaya three.js tidak masuk bundle awal halaman. */
export function LazyDroneViewer(props: DroneViewerProps) {
  return (
    <Suspense fallback={<p className="av-empty av-drone-viewer__fallback">Memuat model 3D</p>}>
      <DroneViewer {...props} />
    </Suspense>
  );
}
