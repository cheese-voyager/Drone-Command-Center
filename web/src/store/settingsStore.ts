import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Host yang sama dengan halaman ini, supaya HP di jaringan yang sama tidak mencari backend di "localhost"-nya sendiri. */
export const DEFAULT_API_URL = `http://${window.location.hostname}:8000`;

interface SettingsState {
  apiUrl: string;
  username: string;
  password: string;
  brokerHost: string;
  weatherUseManual: boolean;
  weatherLat: string;
  weatherLon: string;
  theme: "dark" | "light";
  /** Mode data simulasi. Tidak dipersist: setiap muat ulang kembali ke drone nyata, sama seperti Mobile. */
  dummyMode: boolean;
  /** Id widget Overview yang disembunyikan. Disimpan sebagai daftar sembunyi agar widget baru tampil bawaan. */
  overviewHidden: string[];
  setOverviewWidget: (id: string, visible: boolean) => void;
  setOverviewHidden: (ids: string[]) => void;
  setApiUrl: (apiUrl: string) => void;
  setUsername: (username: string) => void;
  setPassword: (password: string) => void;
  setBrokerHost: (brokerHost: string) => void;
  setWeatherUseManual: (useManual: boolean) => void;
  setWeatherLat: (lat: string) => void;
  setWeatherLon: (lon: string) => void;
  setTheme: (theme: "dark" | "light") => void;
  setDummyMode: (dummyMode: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiUrl: import.meta.env.VITE_API_URL ?? DEFAULT_API_URL,
      username: import.meta.env.VITE_MQTT_USER ?? "",
      password: import.meta.env.VITE_MQTT_PASSWORD ?? "",
      brokerHost: "",
      weatherUseManual: false,
      weatherLat: "",
      weatherLon: "",
      theme: "dark",
      dummyMode: false,
      overviewHidden: [],
      setOverviewWidget: (id, visible) =>
        set((state) => {
          const rest = state.overviewHidden.filter((item) => item !== id);
          return { overviewHidden: visible ? rest : [...rest, id] };
        }),
      setOverviewHidden: (overviewHidden) => set({ overviewHidden }),
      setApiUrl: (apiUrl) => set({ apiUrl }),
      setUsername: (username) => set({ username }),
      setPassword: (password) => set({ password }),
      setBrokerHost: (brokerHost) => set({ brokerHost }),
      setWeatherUseManual: (weatherUseManual) => set({ weatherUseManual }),
      setWeatherLat: (weatherLat) => set({ weatherLat }),
      setWeatherLon: (weatherLon) => set({ weatherLon }),
      setTheme: (theme) => set({ theme }),
      setDummyMode: (dummyMode) => set({ dummyMode }),
    }),
    {
      name: "drone-settings",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ ...state, password: "", dummyMode: false }),
    },
  ),
);
