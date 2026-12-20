export type LandingTheme = "day" | "sunset" | "night";

export interface LandingThemePreset {
  background: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambient: { intensity: number; color: string };
  hemi: { sky: string; ground: string; intensity: number };
  sun: { position: [number, number, number]; intensity: number; color: string };
  fill: { position: [number, number, number]; intensity: number; color: string };
  accent: { position: [number, number, number]; intensity: number; color: string };
  skyCloudOpacity: number;
  skyCloudTint: string;
  atmosphereColor: string;
  atmosphereOpacity: number;
  lightsOn: boolean;
  lampIntensity: number;
  droneLight: { color: string; intensity: number; beamOpacity: number };
  stageGradient: string;
}

export const LANDING_THEMES: Record<LandingTheme, LandingThemePreset> = {
  day: {
    background: "#d3e3ea",
    fogColor: "#dde8d3",
    fogNear: 42,
    fogFar: 112,
    ambient: { intensity: 0.82, color: "#fff4df" },
    hemi: { sky: "#b8dced", ground: "#557d58", intensity: 0.74 },
    sun: { position: [12, 18, 10], intensity: 1.28, color: "#fff0d2" },
    fill: { position: [-12, 10, -10], intensity: 0.46, color: "#b8d4e6" },
    accent: { position: [-8, 6, 14], intensity: 0.22, color: "#e89b5e" },
    skyCloudOpacity: 0.94,
    skyCloudTint: "#f7fbfd",
    atmosphereColor: "#8ec2ce",
    atmosphereOpacity: 0.4,
    lightsOn: false,
    lampIntensity: 0,
    droneLight: { color: "#fff1c9", intensity: 0, beamOpacity: 0 },
    stageGradient:
      "radial-gradient(ellipse at 74% 16%, rgba(255,255,255,0.72), transparent 34%), radial-gradient(ellipse at 20% 14%, rgba(255,255,255,0.32), transparent 28%), linear-gradient(180deg, #bfd7e5 0%, #d0e1eb 24%, #d7e5ca 58%, #ebe8d0 100%)",
  },
  sunset: {
    background: "#f2c89a",
    fogColor: "#f0d2b0",
    fogNear: 38,
    fogFar: 105,
    ambient: { intensity: 0.72, color: "#ffd9b0" },
    hemi: { sky: "#ffb07a", ground: "#5a6b4a", intensity: 0.62 },
    sun: { position: [18, 8, 12], intensity: 1.35, color: "#ffb066" },
    fill: { position: [-12, 8, -10], intensity: 0.32, color: "#8ab0d8" },
    accent: { position: [-6, 4, 14], intensity: 0.45, color: "#ff7a45" },
    skyCloudOpacity: 0.82,
    skyCloudTint: "#ffd7bf",
    atmosphereColor: "#ffbf8f",
    atmosphereOpacity: 0.34,
    lightsOn: true,
    lampIntensity: 0.65,
    droneLight: { color: "#ffe2a8", intensity: 2.4, beamOpacity: 0.09 },
    stageGradient:
      "radial-gradient(ellipse at 72% 18%, rgba(255,214,170,0.85), transparent 34%), radial-gradient(ellipse at 18% 12%, rgba(255,236,210,0.35), transparent 28%), linear-gradient(180deg, #7ea7d6 0%, #f0b07a 28%, #f3cda2 58%, #efe0be 100%)",
  },
  night: {
    background: "#16293c",
    fogColor: "#1c3348",
    fogNear: 36,
    fogFar: 102,
    ambient: { intensity: 0.42, color: "#9dc0dc" },
    hemi: { sky: "#355d80", ground: "#22382c", intensity: 0.46 },
    sun: { position: [10, 16, 8], intensity: 0.34, color: "#b6d2ff" },
    fill: { position: [-12, 10, -10], intensity: 0.22, color: "#7398c2" },
    accent: { position: [-8, 5, 14], intensity: 0.14, color: "#89b2ff" },
    skyCloudOpacity: 0.2,
    skyCloudTint: "#a8c4e0",
    atmosphereColor: "#9ec8ff",
    atmosphereOpacity: 0.14,
    lightsOn: true,
    lampIntensity: 2.2,
    droneLight: { color: "#fff3c4", intensity: 7.5, beamOpacity: 0.24 },
    stageGradient:
      "radial-gradient(ellipse at 74% 16%, rgba(170,210,255,0.14), transparent 30%), radial-gradient(ellipse at 22% 14%, rgba(120,160,210,0.08), transparent 28%), linear-gradient(180deg, #0d1d2d 0%, #16293c 32%, #1b384b 62%, #1f4038 100%)",
  },
};
