/* Ikon kartu: gaya sama dengan shellIcons (stroke 1.8, viewBox 24). */
const ICONS = {
  gps: "M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21zM12 7.2a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z",
  battery: "M3 8h15v8H3zM21 10.5v3M6 11v2M9.5 11v2M13 11v2",
  altitude: "M12 20V5M6.5 10.5 12 5l5.5 5.5M4 20h16",
  health: "M3 12h4l2.5-6 4 12 2.5-6h5",
  time: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.5l3 2",
  flights: "M4 19h16M6 15l3.5-4 3 2.5L18 7M14 7h4v4",
  distance: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7",
  seed: "M12 21v-9M12 12c0-4 3-6.5 7.5-6.5C19.5 10 16.5 12 12 12zM12 15c0-3-2.3-5-6.5-5C5.5 13.5 8 15 12 15z",
  drop: "M12 4s6 6.6 6 10.5a6 6 0 0 1-12 0C6 10.6 12 4 12 4z",
  cloud: "M7 18h10a4 4 0 0 0 .5-8A5.5 5.5 0 0 0 7 9.5 4.3 4.3 0 0 0 7 18z",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  speed: "M4.5 17a8.5 8.5 0 1 1 15 0M12 14l3.5-4.5M12 13a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z",
  link: "M5 8.5a10 10 0 0 1 14 0M7.8 11.8a6 6 0 0 1 8.4 0M12 15a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z",
  attitude: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4.5 14.5l15-5",
  motor: "M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM10 12H3.5M20.5 12H14M12 10V3.5M12 20.5V14",
} as const;

export type CardIconName = keyof typeof ICONS;

export function CardIcon({ name, size = 20 }: { name: CardIconName; size?: number }) {
  return (
    <svg className="av-cardicon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}
