import { useSearchParams } from "react-router-dom";
import { DropControlPage } from "./DropControlPage";
import { SeedPage } from "./SeedPage";

export function DropperPage() {
  const [params] = useSearchParams();
  return params.get("tab") === "benih" ? <SeedPage /> : <DropControlPage />;
}
