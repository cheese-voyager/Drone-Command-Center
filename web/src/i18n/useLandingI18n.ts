import { useEffect, useState } from "react";
import { dictionaries, getInitialLanguage, persistLanguage } from "./index";
import type { LandingDictionary, LandingLanguage } from "./types";

interface LandingI18n {
  language: LandingLanguage;
  setLanguage: (language: LandingLanguage) => void;
  t: LandingDictionary;
}

export function useLandingI18n(): LandingI18n {
  const [language, setLanguageState] = useState<LandingLanguage>(() => getInitialLanguage());

  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = dictionaries[language].meta.htmlLang;
    return () => {
      document.documentElement.lang = previous;
    };
  }, [language]);

  const setLanguage = (next: LandingLanguage) => {
    setLanguageState(next);
    persistLanguage(next);
  };

  return { language, setLanguage, t: dictionaries[language] };
}
