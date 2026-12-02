import type { LandingDictionary } from "../../../i18n/types";
import type { WorkshopTaskStatus } from "../../../data/workshopTeam";
import type { WorkshopMember } from "../../../data/workshopTeam";
import { Icon } from "../../landing/hud/icons";

export function TechnicianDetailPanel({
  member,
  copy,
  onClose,
}: {
  member: WorkshopMember;
  copy: LandingDictionary["scene"]["lab"]["detail"];
  onClose: () => void;
}) {
  const statusLabel: Record<WorkshopTaskStatus, string> = {
    completed: copy.taskStatus.completed,
    "in-progress": copy.taskStatus.inProgress,
    upcoming: copy.taskStatus.upcoming,
  };

  return (
    <aside className="lab-detail" role="dialog" aria-modal="false" aria-label={copy.heading} data-testid="lab-detail">
      <header className="lab-detail-head">
        <div>
          <small>{copy.heading}</small>
          <h2>{member.name}</h2>
          <p>{member.division} Â· {member.role}</p>
        </div>
        <button type="button" className="lab-detail-close" onClick={onClose} aria-label={copy.close}>
          <Icon name="close" size={16} />
        </button>
      </header>
      <div className="lab-detail-meta">
        <span className="lab-status">{member.status}</span>
        <span><b>{copy.workstation}:</b> {member.workstation}</span>
      </div>
      <p className="lab-bio">{member.bio}</p>
      <section>
        <h3>{copy.hardware}</h3>
        <ul className="lab-hardware">
          {member.hardwareHandled.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{copy.tasks}</h3>
        <ul className="lab-tasks">
          {member.tasks.map((task) => (
            <li key={task.id}>
              <div className="lab-task-head">
                <strong>{task.title}</strong>
                <span data-status={task.status}>{statusLabel[task.status]}</span>
              </div>
              <p>{task.description}</p>
              <div
                className="lab-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={task.progress}
                aria-label={task.title}
              >
                <i style={{ width: `${task.progress}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <button type="button" className="lab-detail-back" onClick={onClose}>
        {copy.close}
      </button>
    </aside>
  );
}

