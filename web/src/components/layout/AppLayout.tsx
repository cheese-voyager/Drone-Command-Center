import { Outlet } from "react-router-dom";
import { AppHeader } from "./AppHeader";
import { SimulationBanner } from "./SimulationBanner";

/**
 * Shell dashboard. Header dan navigasi datar tidak menentukan isi halaman:
 * setiap halaman bebas menyusun layout internalnya di dalam <main>.
 */
export function AppLayout() {
  return (
    <div className="app-shell av-app av-shell">
      <a className="av-skip" href="#av-main">
        Lewati ke konten
      </a>
      <AppHeader />
      <SimulationBanner />
      <main id="av-main" className="app-content app-main av-main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
