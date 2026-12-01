import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { DroneProvider } from "./components/layout/DroneProvider";
import { router } from "./routes";
import { useSettingsStore } from "./store/settingsStore";

export default function App() {
  const theme = useSettingsStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "light" ? "#f3f5f6" : "#151f28");
    }
  }, [theme]);

  return (
    <DroneProvider>
      <RouterProvider router={router} />
    </DroneProvider>
  );
}
