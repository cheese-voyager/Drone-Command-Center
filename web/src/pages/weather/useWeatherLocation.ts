import { useDroneStore } from "../../store/droneStore";
import { useSettingsStore } from "../../store/settingsStore";
import { DEFAULT_MAP_CENTER } from "../../utils/constants";
import { isValidCoord } from "../../utils/geo";

export type WeatherSource = "manual" | "gps" | "default";

/**
 * Sumber lokasi prakiraan (logika sama dengan sebelumnya, dipakai halaman Cuaca dan detail):
 * koordinat manual bila diaktifkan dan valid, GPS drone bila ada, selain itu titik default ITENAS.
 */
export function useWeatherLocation() {
  const status = useDroneStore((state) => state.status);
  const weatherUseManual = useSettingsStore((state) => state.weatherUseManual);
  const weatherLat = useSettingsStore((state) => state.weatherLat);
  const weatherLon = useSettingsStore((state) => state.weatherLon);

  const manualLat = Number(weatherLat);
  const manualLon = Number(weatherLon);
  const manualFilled = weatherLat.trim() !== "" && weatherLon.trim() !== "";
  const manualValid = manualFilled && Number.isFinite(manualLat) && Number.isFinite(manualLon) && isValidCoord(manualLat, manualLon);
  const droneLat = status?.lat ?? null;
  const droneLon = status?.lon ?? null;
  const usingDefault = !weatherUseManual && (droneLat === null || droneLon === null);
  const lat = weatherUseManual ? (manualValid ? manualLat : null) : (droneLat ?? DEFAULT_MAP_CENTER.lat);
  const lon = weatherUseManual ? (manualValid ? manualLon : null) : (droneLon ?? DEFAULT_MAP_CENTER.lon);
  const source: WeatherSource = weatherUseManual ? "manual" : usingDefault ? "default" : "gps";

  return { lat, lon, source, weatherUseManual, manualValid, usingDefault };
}

export const SOURCE_LABEL: Record<WeatherSource, string> = {
  manual: "Koordinat manual",
  gps: "GPS drone",
  default: "Lokasi default ITENAS Bandung",
};
