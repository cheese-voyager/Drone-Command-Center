import type { LandingTheme } from "../../landing/scene/theme";

export interface LabThemePreset {
  background: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambient: { intensity: number; color: string };
  sun: { position: [number, number, number]; intensity: number; color: string };
  fill: { position: [number, number, number]; intensity: number; color: string };
  horizon: { color: string; opacity: number };
  lightsOn: boolean;
  lampIntensity: number;
  lampColor: string;
}

export const LAB_THEMES: Record<LandingTheme, LabThemePreset> = {
  day: {
    background: "#dde4dd",
    fogColor: "#dde4dd",
    fogNear: 34,
    fogFar: 72,
    ambient: { intensity: 1.05, color: "#fff6e6" },
    sun: { position: [12, 18, 10], intensity: 1.25, color: "#fff2d6" },
    fill: { position: [-10, 8, -8], intensity: 0.32, color: "#cfe2e8" },
    horizon: { color: "#c6d1c8", opacity: 0.45 },
    lightsOn: false,
    lampIntensity: 0,
    lampColor: "#fff1c9",
  },
  sunset: {
    background: "#e3c7ac",
    fogColor: "#e3c7ac",
    fogNear: 36,
    fogFar: 74,
    ambient: { intensity: 0.8, color: "#ffe0bd" },
    sun: { position: [18, 9, 12], intensity: 0.95, color: "#ffb066" },
    fill: { position: [-10, 8, -8], intensity: 0.25, color: "#98b7d3" },
    horizon: { color: "#e8b18a", opacity: 0.38 },
    lightsOn: true,
    lampIntensity: 8,
    lampColor: "#ffd9a3",
  },
  night: {
    background: "#12222f",
    fogColor: "#162a38",
    fogNear: 30,
    fogFar: 66,
    ambient: { intensity: 0.36, color: "#9cc0df" },
    sun: { position: [10, 16, 8], intensity: 0.18, color: "#9fc5ff" },
    fill: { position: [-10, 8, -8], intensity: 0.14, color: "#5f86b8" },
    horizon: { color: "#274763", opacity: 0.3 },
    lightsOn: true,
    lampIntensity: 18,
    lampColor: "#ffd9a3",
  },
};
