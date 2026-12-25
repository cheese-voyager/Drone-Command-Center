import { useSearchParams } from "react-router-dom";

/** Pemilih tampilan di halaman Dropper: kontrol drop atau inventori benih. */
export function DropperTabs() {
  const [params, setParams] = useSearchParams();
  const seed = params.get("tab") === "benih";
  return (
    <div className="av-segmented" role="group" aria-label="Bagian Dropper">
      <button type="button" aria-pressed={!seed} onClick={() => setParams({})}>
        Drop
      </button>
      <button type="button" aria-pressed={seed} onClick={() => setParams({ tab: "benih" })}>
        Benih
      </button>
    </div>
  );
}
