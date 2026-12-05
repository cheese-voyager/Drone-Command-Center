import { Link } from "react-router-dom";
import { Panel } from "../components/ui/kit";

export default function NotFoundPage() {
  return (
    <Panel title="Halaman tidak ada">
      <p className="note" style={{ marginBottom: 14 }}>
        Alamat ini tidak cocok dengan halaman mana pun.
      </p>
      <Link className="btn primary" to="/" style={{ textDecoration: "none", width: "fit-content" }}>
        Kembali ke dashboard
      </Link>
    </Panel>
  );
}
