import { en } from "./en";
import { id } from "./id";
import type { LandingDictionary, LandingLanguage } from "./types";

export const dictionaries: Record<LandingLanguage, LandingDictionary> = { id, en };
export const LANGUAGE_STORAGE_KEY = "av-lang";

function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function isLandingLanguage(value: unknown): value is LandingLanguage {
  return value === "id" || value === "en";
}

export function readStoredLanguage(storage: Storage | null = getStorage()): LandingLanguage | null {
  const stored = storage?.getItem(LANGUAGE_STORAGE_KEY) ?? null;
  return isLandingLanguage(stored) ? stored : null;
}

export function getInitialLanguage(
  search: string = window.location.search,
  stored: LandingLanguage | null = readStoredLanguage(),
  languages: readonly string[] = [...(navigator.languages ?? []), navigator.language],
): LandingLanguage {
  const fromQuery = new URLSearchParams(search).get("lang");
  if (isLandingLanguage(fromQuery)) {
    return fromQuery;
  }
  if (stored) {
    return stored;
  }
  if (languages.some((code) => code.toLowerCase().startsWith("id"))) {
    return "id";
  }
  return "id";
}

export function persistLanguage(language: LandingLanguage, storage: Storage | null = getStorage()): void {
  storage?.setItem(LANGUAGE_STORAGE_KEY, language);
}
