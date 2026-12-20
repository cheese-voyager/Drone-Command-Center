import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { NAV_ITEMS, itemForPath } from "./navigation";
import { ShellIcon } from "./shellIcons";
import { useDismiss } from "./useDismiss";

/**
 * Navigasi satu baris. Tautan yang tidak muat turun ke baris kedua daftar (flex-wrap), jadi lebarnya selalu
 * terukur; baris itu tidak terlihat dan isinya disajikan lewat tombol menu. Tanpa ukuran layar yang ditulis tetap.
 */
export function MainNav() {
  const { pathname } = useLocation();
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [fits, setFits] = useState(NAV_ITEMS.length);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const measure = () => {
      const items = [...ul.children] as HTMLElement[];
      const wrapped = items.findIndex((item) => item.offsetTop > items[0].offsetTop);
      setFits(wrapped === -1 ? items.length : wrapped);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    // Tautan ikut diamati: lebarnya berubah saat font selesai dimuat.
    const observer = new ResizeObserver(measure);
    observer.observe(ul);
    for (const item of ul.children) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  useEffect(() => setOpen(false), [pathname, fits]);
  useDismiss(open, () => setOpen(false), root, button);

  const more = NAV_ITEMS.slice(fits);
  const activeInMore = more.find((item) => item === itemForPath(pathname));

  return (
    <nav className="av-mainnav" aria-label="Navigasi utama" ref={root}>
      <ul ref={list}>
        {NAV_ITEMS.map((item, index) => (
          <li key={item.to} data-wrapped={index >= fits || undefined}>
            <NavLink to={item.to} className="av-mainnav__link">
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
      {more.length > 0 ? (
        <>
          <button
            ref={button}
            type="button"
            className={`av-mainnav__link av-mainnav__more${activeInMore ? " active" : ""}`}
            aria-expanded={open}
            aria-controls="av-navmore"
            aria-label={activeInMore ? `Halaman lainnya, sekarang ${activeInMore.label}` : "Halaman lainnya"}
            onClick={() => setOpen((value) => !value)}
          >
            {activeInMore?.label ?? "Lainnya"}
            <ShellIcon name="caret" size={16} />
          </button>
          <div id="av-navmore" className="av-navmore av-surface av-surface--raised" hidden={!open}>
            {more.map((item) => (
              <NavLink key={item.to} to={item.to} className="av-drawer__link">
                {item.label}
              </NavLink>
            ))}
          </div>
        </>
      ) : null}
    </nav>
  );
}
