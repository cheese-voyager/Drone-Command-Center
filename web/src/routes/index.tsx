import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { DetailLayout } from "../components/layout/DetailLayout";
import { BatteryPage } from "../pages/BatteryPage";
import { ComponentPage } from "../pages/ComponentPage";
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
import {
  BatteryDetailPage,
  DropDetailPage,
  FlightDetailPage,
  MapDetailPage,
  SeedDetailPage,
  StatusDetailPage,
  ThrusterDetailPage,
  VideoDetailPage,
  WeatherDetailPage,
} from "../pages/detail/DetailPages";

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
      { path: "komponen/:id", element: <ComponentPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  {
    path: "/detail",
    element: <DetailLayout />,
    children: [
      { index: true, element: <Navigate to="/detail/status" replace /> },
      { path: "status", element: <StatusDetailPage /> },
      { path: "peta", element: <MapDetailPage /> },
      { path: "drop", element: <DropDetailPage /> },
      { path: "thruster", element: <ThrusterDetailPage /> },
      { path: "baterai", element: <BatteryDetailPage /> },
      { path: "benih", element: <SeedDetailPage /> },
      { path: "video", element: <VideoDetailPage /> },
      { path: "cuaca", element: <WeatherDetailPage /> },
      { path: "penerbangan", element: <FlightDetailPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
