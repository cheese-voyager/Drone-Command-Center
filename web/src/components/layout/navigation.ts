export interface NavItem {
  to: string;
  label: string;
}

/*
 * Navigasi datar: setiap kategori data langsung tersedia di navbar, tanpa submenu atau menu bersarang.
 * Enam yang utama (Overview, Battery, Dropper, Mission Map, Flight Data, Settings) di posisi tetap;
 * halaman pendukung (kamera, tes motor, benih, cuaca, analitik) tetap satu klik dari navbar.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Overview" },
  { to: "/battery", label: "Battery" },
  { to: "/drop", label: "Dropper" },
  { to: "/map", label: "Mission Map" },
  { to: "/flights", label: "Flight Data" },
  { to: "/video", label: "Camera" },
  { to: "/thruster", label: "Motor Test" },
  { to: "/seed", label: "Seed" },
  { to: "/weather", label: "Weather" },
  { to: "/analytics", label: "Analytics" },
  { to: "/settings", label: "Settings" },
];

export function itemForPath(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
}
