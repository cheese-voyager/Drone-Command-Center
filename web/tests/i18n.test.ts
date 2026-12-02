import { describe, expect, it } from "vitest";
import { dictionaries, getInitialLanguage } from "../src/i18n";
import { en } from "../src/i18n/en";
import { id } from "../src/i18n/id";

function collectKeys(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((child, index) => collectKeys(child, `${prefix}.${index}`));
  }
  if (typeof value !== "object" || value === null) {
    return [prefix];
  }
  return Object.entries(value).flatMap(([key, child]) => collectKeys(child, prefix ? `${prefix}.${key}` : key));
}

describe("landing i18n", () => {
  it("uses identical keys for ID and EN dictionaries", () => {
    expect(collectKeys(id).sort()).toEqual(collectKeys(en).sort());
  });

  it("exposes both dictionaries", () => {
    expect(dictionaries.id).toBe(id);
    expect(dictionaries.en).toBe(en);
  });

  it("prefers the query parameter", () => {
    expect(getInitialLanguage("?lang=en", "id", ["id-ID"])).toBe("en");
  });

  it("uses the stored language when the query is absent", () => {
    expect(getInitialLanguage("", "en", ["id-ID"])).toBe("en");
  });

  it("defaults to Indonesian", () => {
    expect(getInitialLanguage("", null, ["en-US"])).toBe("id");
  });
});
