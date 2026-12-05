import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AppLayout } from "./AppLayout";
import DashboardPage from "../pages/DashboardPage";
import BatteryPage from "../pages/BatteryPage";
import ThrusterTestPage from "../pages/ThrusterTestPage";
import FlightPage from "../pages/FlightPage";
import SeedPage from "../pages/SeedPage";
import DropControlPage from "../pages/DropControlPage";
import DropHistoryPage from "../pages/DropHistoryPage";
import VideoPage from "../pages/VideoPage";
import SettingsPage from "../pages/SettingsPage";
import NotFoundPage from "../pages/NotFoundPage";

// Leaflet cukup berat, dimuat hanya saat halaman peta/riwayat dibuka
const MapPage = lazy(() => import("../pages/MapPage"));

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="baterai" element={<BatteryPage />} />
        <Route path="motor" element={<ThrusterTestPage />} />
        <Route path="penerbangan" element={<FlightPage />} />
        <Route
          path="peta"
          element={
            <Suspense fallback={<p className="note">Memuat peta…</p>}>
              <MapPage />
            </Suspense>
          }
        />
        <Route path="benih" element={<SeedPage />} />
        <Route path="drop" element={<DropControlPage />} />
        <Route path="riwayat" element={<DropHistoryPage />} />
        <Route path="kamera" element={<VideoPage />} />
        <Route path="sistem" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
