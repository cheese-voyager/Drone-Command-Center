export type CommandMode = "overview" | "mission" | "assets" | "contact";
export type LandingLayer = CommandMode;
export type SceneLayer = CommandMode;
export type LandingIcon = "overview" | "mission" | "assets" | "contact" | "close";

export type CommandModeInfo = {
  id: CommandMode;
  icon: LandingIcon;
  sectionId: string;
};

export const COMMAND_MODES: CommandModeInfo[] = [
  { id: "overview", icon: "overview", sectionId: "layer-overview" },
  { id: "mission", icon: "mission", sectionId: "layer-mission" },
  { id: "assets", icon: "assets", sectionId: "layer-assets" },
  { id: "contact", icon: "contact", sectionId: "layer-contact" },
];

export const LANDING_LAYERS = COMMAND_MODES;
