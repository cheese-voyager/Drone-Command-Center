import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { BatteryPage } from "../pages/BatteryPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DropControlPage } from "../pages/DropControlPage";
import { FlightHistoryPage } from "../pages/FlightHistoryPage";
import { AnalyticsPage } from "../pages/AnalyticsPage";
import { MapPage } from "../pages/MapPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { SeedPage } from "../pages/SeedPage";
import { SettingsPage } from "../pages/SettingsPage";
import { ThrusterTestPage } from "../pages/ThrusterTestPage";
import { VideoPage } from "../pages/VideoPage";
import { WeatherPage } from "../pages/WeatherPage";
import { StatusPage } from "../pages/StatusPage";

const LandingPage = lazy(() => import("../pages/LandingPage").then((module) => ({ default: module.LandingPage })));

export const routes: RouteObject[] = [
  { path: "/", element: <Navigate to="/home" replace /> },
  {
    path: "/home",
    element: (
      <Suspense fallback={<div className="empty">Memuat...</div>}>
        <LandingPage />
      </Suspense>
    ),
  },
  {
    element: <AppLayout />,
    children: [
      // Preflight kini bagian dari Flight Data; tautan landing dan bookmark lama tetap jalan.
      { path: "preflight", element: <Navigate to="/flights" replace /> },
      { path: "dashboard", element: <DashboardPage /> },
      { path: "map", element: <MapPage /> },
      { path: "drop", element: <DropControlPage /> },
      { path: "thruster", element: <ThrusterTestPage /> },
      { path: "battery", element: <BatteryPage /> },
      { path: "seed", element: <SeedPage /> },
      { path: "history", element: <Navigate to="/drop?tab=riwayat" replace /> },
      { path: "flights", element: <FlightHistoryPage /> },
      { path: "analytics", element: <AnalyticsPage /> },
      { path: "video", element: <VideoPage /> },
      { path: "weather", element: <WeatherPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "status", element: <StatusPage /> },
      // Halaman detail lama sudah dilebur ke halaman utama; bookmark lama tidak berakhir di 404.
      { path: "detail/*", element: <Navigate to="/dashboard" replace /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
