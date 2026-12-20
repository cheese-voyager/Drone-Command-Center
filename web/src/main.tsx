import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Gaya bersama sebelum App: CSS tiap halaman (diimpor lewat App) harus datang sesudahnya.
import "leaflet/dist/leaflet.css";
import "./styles/globals.css";
import "./styles/layout.css";
import "./styles/dashboard.css";
import App from "./App";
import { ToastProvider } from "./components/ui/Toast";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>,
);
