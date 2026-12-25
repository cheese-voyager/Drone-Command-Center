export interface NavItem {
  to: string;
  label: string;
}

/* Navigasi datar. Benih ada di dalam Dropper; Weather dan Analytics tetap bisa dibuka lewat URL. */
export const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Overview" },
  { to: "/battery", label: "Battery" },
  { to: "/drop", label: "Dropper" },
  { to: "/map", label: "Misi" },
  { to: "/flights", label: "Flight History" },
  { to: "/video", label: "Camera" },
  { to: "/thruster", label: "Motor Test" },
  { to: "/settings", label: "Settings" },
];

export function itemForPath(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
}
