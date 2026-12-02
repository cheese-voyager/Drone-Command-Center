export type CommandMode = "overview" | "mission" | "assets" | "control" | "legend";
export type LandingLayer = CommandMode;
export type SceneLayer = CommandMode;
export type LandingIcon = "overview" | "mission" | "assets" | "control" | "legend" | "close";

export type CommandModeInfo = {
  id: CommandMode;
  icon: LandingIcon;
  sectionId: string;
};

export const COMMAND_MODES: CommandModeInfo[] = [
  { id: "overview", icon: "overview", sectionId: "layer-overview" },
  { id: "mission", icon: "mission", sectionId: "layer-mission" },
  { id: "assets", icon: "assets", sectionId: "layer-assets" },
  { id: "control", icon: "control", sectionId: "layer-control" },
  { id: "legend", icon: "legend", sectionId: "layer-legend" },
];

export const LANDING_LAYERS = COMMAND_MODES;
