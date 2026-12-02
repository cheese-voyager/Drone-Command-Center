import { useState } from "react";
import type { CSSProperties } from "react";
import type { LandingModeCopy } from "../../../i18n/types";
import { COMMAND_MODES } from "../../../data/radialMenu";
import type { CommandMode } from "../../../data/radialMenu";
import { Icon } from "./icons";

type LayerSidebarProps = {
  activeMode: CommandMode;
  modes: LandingModeCopy[];
  label: string;
  openLabel: string;
  closeLabel: string;
  onSelect: (mode: CommandMode) => void;
};

export function LayerSidebar({
  activeMode,
  modes,
  label,
  openLabel,
  closeLabel,
  onSelect,
}: LayerSidebarProps) {
  const [open, setOpen] = useState(true);

  return (
    <nav
      className={`lp3d-layer-sidebar${open ? "" : " lp3d-layer-sidebar--closed"}`}
      aria-label={label}
    >
      <button
        type="button"
        className="lp3d-sidebar-toggle"
        aria-label={open ? closeLabel : openLabel}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name={open ? "chevronLeft" : "chevronRight"} size={16} />
      </button>
      {open &&
        COMMAND_MODES.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={`lp3d-layer-tab${activeMode === item.id ? " active" : ""}`}
            style={{ "--index": index } as CSSProperties}
            aria-current={activeMode === item.id ? "true" : undefined}
            onClick={() => onSelect(item.id)}
          >
            <Icon name={item.icon} size={16} />
            <span>{modes[index]?.label ?? modes[0]?.label}</span>
          </button>
        ))}
    </nav>
  );
}
