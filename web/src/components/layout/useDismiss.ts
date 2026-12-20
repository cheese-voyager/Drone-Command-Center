import { useEffect, type RefObject } from "react";

/** Menutup panel lepas dengan Escape (fokus kembali ke tombolnya) atau klik di luar `root`. */
export function useDismiss(open: boolean, close: () => void, root: RefObject<HTMLElement>, button: RefObject<HTMLElement>) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      button.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
    // close selalu setter lokal; yang menentukan hanya status buka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}
