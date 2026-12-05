import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/hanken-grotesk";
import "leaflet/dist/leaflet.css";
import "./styles/theme.css";
import { LiveProvider } from "./app/live";
import { AppRoutes } from "./app/routes";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <LiveProvider>
        <AppRoutes />
      </LiveProvider>
    </HashRouter>
  </StrictMode>,
);
