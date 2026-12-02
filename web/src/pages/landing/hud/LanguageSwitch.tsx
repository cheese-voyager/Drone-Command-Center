import type { LandingLanguage } from "../../../i18n/types";

interface LanguageSwitchProps {
  language: LandingLanguage;
  label: string;
  onChange: (language: LandingLanguage) => void;
}

export function LanguageSwitch({ language, label, onChange }: LanguageSwitchProps) {
  return (
    <div className="lp3d-lang" role="group" aria-label={label}>
      <button
        type="button"
        className="lp3d-lang-button"
        aria-pressed={language === "id"}
        onClick={() => onChange("id")}
      >
        ID
      </button>
      <span className="lp3d-lang-divider" aria-hidden="true">
        |
      </span>
      <button
        type="button"
        className="lp3d-lang-button"
        aria-pressed={language === "en"}
        onClick={() => onChange("en")}
      >
        EN
      </button>
    </div>
  );
}
