import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Host yang sama dengan halaman ini, supaya HP di jaringan yang sama tidak mencari backend di "localhost"-nya sendiri. */
export const DEFAULT_API_URL = `http://${window.location.hostname}:8000`;

/** Batas kartu di atas peta Overview: tiga per kolom, muat tanpa gulir di laptop 1366x768 (overview.css). */
export const OVERVIEW_CARDS_MAX = 6;
/** Susunan awal kartu di atas peta. Id harus ada di OVERVIEW_CARDS (pages/overview/widgets.tsx). */
export const OVERVIEW_CARDS_DEFAULT = ["flight", "drone", "weather", "power", "seed", "drops"];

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
  /** Kartu yang tampil di atas peta Overview, paling banyak OVERVIEW_CARDS_MAX. Output motor selalu tampil di bawah. */
  overviewCards: string[];
  setOverviewCard: (id: string, on: boolean) => void;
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
      overviewCards: OVERVIEW_CARDS_DEFAULT,
      setOverviewCard: (id, on) =>
        set((state) => {
          const rest = state.overviewCards.filter((item) => item !== id);
          return { overviewCards: on && rest.length < OVERVIEW_CARDS_MAX ? [...rest, id] : rest };
        }),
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
      // Versi 1: susunan kartu Overview berganti (Cuaca menggantikan Status sistem); susunan lama tidak dipakai lagi.
      version: 1,
      migrate: (persisted) => {
        const { overviewCards: _old, ...rest } = persisted as Partial<SettingsState>;
        return rest as SettingsState;
      },
      // Simpanan lama bisa berisi lebih dari batas; dipotong supaya Pengaturan dan Overview menampilkan daftar yang sama.
      merge: (persisted, current) => {
        const saved = persisted as Partial<SettingsState>;
        // "mode" (baris Mode & GPS) sudah dihapus; dibuang supaya tidak memakan jatah batas.
        const cards = Array.isArray(saved.overviewCards) ? saved.overviewCards.filter((id) => id !== "mode").slice(0, OVERVIEW_CARDS_MAX) : current.overviewCards;
        return { ...current, ...saved, overviewCards: cards };
      },
    },
  ),
);
