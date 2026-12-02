import { Outlet } from "react-router-dom";
import { AppHeader, ContextNav } from "./AppHeader";

/**
 * Shell dashboard. Header dan sub-navigasi tidak menentukan isi halaman:
 * setiap halaman bebas menyusun layout internalnya di dalam <main>.
 */
export function AppLayout() {
  return (
    <div className="app-shell av-app av-shell">
      <a className="av-skip" href="#av-main">
        Lewati ke konten
      </a>
      <AppHeader />
      <ContextNav />
      <main id="av-main" className="app-content app-main av-main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
