import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MetricGrid } from "../src/components/av/MetricGrid";
import { Meter } from "../src/components/av/Meter";
import { StatusIndicator } from "../src/components/av/StatusIndicator";

const stripComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "");
const css = stripComments(readFileSync(resolve(__dirname, "../src/styles/dashboard.css"), "utf8"));
const pageCss = readdirSync(resolve(__dirname, "../src/styles/pages")).map((file) => stripComments(readFileSync(resolve(__dirname, "../src/styles/pages", file), "utf8")));

function tokens(blockStart: string): Record<string, string> {
  const start = css.indexOf(`${blockStart} {`);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/(--av-[\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1], m[2]]));
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const light = tokens(".av-app");
const dark = { ...light, ...tokens('html[data-theme="dark"] .av-app') };
const TEXT = ["--av-text", "--av-text-2", "--av-link", "--av-accent-text", "--av-ok-text", "--av-warn-text", "--av-danger-text", "--av-offline-text"];
const BACKGROUNDS = ["--av-bg", "--av-surface", "--av-surface-sunken", "--av-surface-raised"];
const FILLS: [string, string][] = [
  ["--av-primary", "--av-on-primary"],
  ["--av-danger", "--av-on-danger"],
];

describe("design system dashboard", () => {
  it.each([
    ["terang", light],
    ["gelap", dark],
  ])("teks tema %s memenuhi WCAG AA 4.5:1", (_, theme) => {
    for (const fg of TEXT) {
      for (const bg of BACKGROUNDS) {
        expect(contrast(theme[fg], theme[bg]), `${fg} di ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    for (const [fill, on] of FILLS) {
      expect(contrast(theme[fill], theme[on]), `${on} di ${fill}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each([css, ...pageCss])("semua selector berada di bawah .av-app agar landing tidak terpengaruh", (source) => {
    const selectors = source
      .replace(/@(media|container)[^{]+\{/g, "")
      .split("}")
      .map((chunk) => chunk.split("{")[0].trim())
      .filter(Boolean);
    for (const group of selectors) {
      for (const selector of group.split(/,(?![^(]*\))/)) {
        expect(selector.trim(), selector).toMatch(/^(html\[data-theme="dark"\] )?\.av-app\b/);
      }
    }
  });

  it.each([null, undefined, Number.NaN])("grid angka tanpa telemetri (%s) tidak menampilkan angka atau satuan", (value) => {
    render(<MetricGrid items={[{ label: "Baterai", value, unit: "%", tone: "ok" }]} />);
    const cell = screen.getByRole("definition");
    expect(cell).toHaveTextContent(/^-$/);
    expect(cell.parentElement).toHaveAttribute("data-empty", "true");
    expect(cell.parentElement).not.toHaveAttribute("data-tone");
  });

  it("grid angka memformat angka dan satuan", () => {
    render(<MetricGrid items={[{ label: "Ketinggian", value: 12.345, unit: "m" }]} />);
    expect(screen.getByRole("definition")).toHaveTextContent("12.3 m");
  });

  it("meter kosong tanpa data dan dibatasi 0 sampai 100", () => {
    const { container, rerender } = render(<Meter value={null} />);
    expect(container.querySelector(".av-meter > span")).toBeNull();
    rerender(<Meter value={140} tone="ok" />);
    expect(container.querySelector(".av-meter > span")).toHaveStyle({ width: "100%" });
  });

  it("status selalu memiliki teks, bukan warna saja", () => {
    render(<StatusIndicator tone="offline" label="Backend offline" />);
    expect(screen.getByText("Backend offline")).toHaveAttribute("data-tone", "offline");
  });
});
