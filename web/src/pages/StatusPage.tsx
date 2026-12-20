import { MissionPlannerGroups } from "../components/status/MissionPlannerGroups";
import "../styles/pages/status.css";

/** Telemetri lengkap Mission Planner (misi, GPS, navigasi, kesehatan, servo, pesan). Dibuka dari status tautan di header. */
export function StatusPage() {
  return (
    <div className="av-page st">
      <header className="av-pagehead">
        <h1 className="av-heading">Status lengkap</h1>
      </header>
      <MissionPlannerGroups />
    </div>
  );
}
