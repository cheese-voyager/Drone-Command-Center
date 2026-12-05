import type { ReactNode } from "react";

const P = (d: ReactNode) =>
  function Icon({ size = 18 }: { size?: number }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {d}
      </svg>
    );
  };

export const IconHome = P(<><path d="M4 11l8-7 8 7" /><path d="M6 10v9h12v-9" /></>);
export const IconBattery = P(<><rect x="3" y="7" width="16" height="10" rx="2" /><path d="M21 11v2" /><path d="M7 10v4M11 10v4" /></>);
export const IconMotor = P(<><circle cx="12" cy="12" r="2" /><path d="M12 10c0-4 2-6 4-6s2 3-1 5M14 12c4 0 6 2 6 4s-3 2-5-1M12 14c0 4-2 6-4 6s-2-3 1-5M10 12c-4 0-6-2-6-4s3-2 5 1" /></>);
export const IconFlight = P(<><circle cx="12" cy="12" r="8" /><path d="M4 12h16" /><path d="M12 4v16" opacity=".35" /></>);
export const IconMap = P(<><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>);
export const IconSeed = P(<><path d="M12 3c4 3 6 6 6 9a6 6 0 01-12 0c0-3 2-6 6-9z" /><path d="M12 9v9" /></>);
export const IconDrop = P(<><path d="M5 4h14l-4 7H9z" /><path d="M12 14v3" /><path d="M10 20h4" /></>);
export const IconHistory = P(<><path d="M3 12a9 9 0 103-6.7" /><path d="M3 4v4h4" /><path d="M12 8v5l3 2" /></>);
export const IconCamera = P(<><path d="M4 8h3l2-2h6l2 2h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>);
export const IconSystem = P(<><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></>);
export const IconStop = P(<><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /></>);
export const IconAlert = P(<><path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17v.5" /></>);
