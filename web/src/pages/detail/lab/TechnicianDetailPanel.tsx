import type { LandingDictionary } from "../../../i18n/types";
import type { WorkshopMember } from "../../../data/workshopTeam";
import { Icon, type IconName } from "../../landing/hud/icons";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function normalizeHref(value: string | undefined, kind: "instagram" | "whatsapp" | "linkedin") {
  if (!value) return undefined;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  if (kind === "instagram") return `https://instagram.com/${value.replace(/^@/, "").trim()}`;
  if (kind === "whatsapp") return `https://wa.me/${value.replace(/[^\d]/g, "")}`;
  return `https://linkedin.com/in/${value.replace(/^@/, "").trim()}`;
}

function toIconName(icon: string): IconName {
  if (icon === "mission") return "missionPlan";
  return icon as IconName;
}

export function TechnicianDetailPanel({
  member,
  copy,
  onClose,
}: {
  member: WorkshopMember;
  copy: LandingDictionary["scene"]["lab"]["detail"];
  onClose: () => void;
}) {
  const socials = [
    { key: "instagram", href: normalizeHref(member.instagram, "instagram"), label: copy.socialInstagram },
    { key: "whatsapp", href: normalizeHref(member.whatsapp, "whatsapp"), label: copy.socialWhatsapp },
    { key: "linkedin", href: normalizeHref(member.linkedin, "linkedin"), label: copy.socialLinkedin },
  ].filter((item): item is { key: "instagram" | "whatsapp" | "linkedin"; href: string; label: string } => Boolean(item.href));
  const online = member.isOnline ?? true;

  return (
    <aside className="lab-detail" role="dialog" aria-modal="true" aria-label={copy.heading} data-testid="lab-detail">
      <header className="lab-detail-head">
        <p className="lab-detail-kicker">{copy.heading}</p>
        <button type="button" className="lab-detail-close" onClick={onClose} aria-label={copy.close}>
          <Icon name="close" size={18} />
        </button>
      </header>

      <div className="lab-id-card">
        <div className="lab-id-photo-wrap">
          <div className="lab-id-photo" aria-hidden={!member.photo}>
            {member.photo ? <img src={member.photo} alt={member.name} /> : <span>{initials(member.name)}</span>}
          </div>
          <span className={`lab-online-badge ${online ? "is-online" : "is-offline"}`}>
            <span className="lab-online-dot" aria-hidden="true" />
            {online ? copy.online : copy.offline}
          </span>
        </div>
        <div className="lab-id-main">
          <h2 className="lab-id-name">{member.name}</h2>
          <p className="lab-id-role">{member.role}</p>
          <div className="lab-id-badge">
            <span>{copy.nrp}. {member.nrp ?? "-"}</span>
            <span className="lab-id-badge-sep" aria-hidden="true">•</span>
            <span>{copy.cohort} {member.cohortYear ?? "-"}{member.classCode ? ` · ${member.classCode}` : ""}</span>
          </div>
        </div>
      </div>

      {(member.onSiteRole?.length || socials.length > 0) ? (
        <section className="lab-detail-section lab-role-social-row" aria-label={copy.onSiteRole}>
          <div className="lab-role-block">
            <h3 className="lab-section-title">{copy.onSiteRole}</h3>
            <div className="lab-role-pills">
              {(member.onSiteRole ?? []).map((role) => (
                <span key={`${role.icon}-${role.label}`} className="lab-role-pill">
                  <Icon name={toIconName(role.icon)} size={13} />
                  <span>{role.label}</span>
                </span>
              ))}
            </div>
          </div>
          {socials.length > 0 ? (
            <div className="lab-socials" aria-label="Social links">
              {socials.map((social) => (
                <a key={social.key} className="lab-social-link" href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label}>
                  <Icon name={social.key} size={16} />
                </a>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {member.contribution ? (
        <section className="lab-contribution" aria-label={copy.contribution}>
          <h3 className="lab-section-title">{copy.contribution}</h3>
          <p>{member.contribution}</p>
        </section>
      ) : null}

      {member.skills?.length ? (
        <section className="lab-detail-section" aria-label={copy.skills}>
          <h3 className="lab-section-title">{copy.skills}</h3>
          <ul className="lab-skills">
            {member.skills.map((skill) => (
              <li key={`${skill.icon}-${skill.label}`} className="lab-skill-item">
                <span className="lab-skill-icon"><Icon name={toIconName(skill.icon)} size={13} /></span>
                <span>{skill.label}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

    </aside>
  );
}

