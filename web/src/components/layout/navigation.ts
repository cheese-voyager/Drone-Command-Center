export interface NavLeaf {
  to: string;
  label: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavLeaf[];
}

/*
 * Navigasi dikelompokkan per fungsi. Grup dengan satu halaman menjadi tautan langsung;
 * grup dengan beberapa halaman membuka sub-navigasi kontekstual di bawah header.
 * "Pengolahan data" mengolah data yang ada (drop backend dan sesi browser); pengolahan
 * historis di backend belum tersedia dan ditandai di halamannya.
 */
export const NAV_GROUPS: NavGroup[] = [
  { id: "overview", label: "Overview", items: [{ to: "/dashboard", label: "Overview" }] },
  {
    id: "misi",
    label: "Misi",
    items: [
      { to: "/map", label: "Peta" },
      { to: "/drop", label: "Drop benih" },
      { to: "/video", label: "Kamera" },
    ],
  },
  {
    id: "perangkat",
    label: "Perangkat",
    items: [
      { to: "/thruster", label: "Tes motor" },
      { to: "/battery", label: "Baterai" },
      { to: "/seed", label: "Benih" },
    ],
  },
  {
    id: "analitik",
    label: "Analitik",
    items: [
      { to: "/flights", label: "Riwayat terbang" },
      { to: "/analytics", label: "Pengolahan data" },
    ],
  },
  { id: "lingkungan", label: "Lingkungan", items: [{ to: "/weather", label: "Cuaca" }] },
  { id: "sistem", label: "Sistem", items: [{ to: "/settings", label: "Pengaturan" }] },
];

export function groupForPath(pathname: string): NavGroup | undefined {
  return NAV_GROUPS.find((group) => group.items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`)));
}
