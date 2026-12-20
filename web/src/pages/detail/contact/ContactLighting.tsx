import { LANDING_THEMES, type LandingTheme } from "../../landing/scene/theme";

export function ContactLighting({ theme }: { theme: LandingTheme }) {
  const t = LANDING_THEMES[theme];
  const dark = theme === "night";
  const sunset = theme === "sunset";
  return (
    <>
      <ambientLight intensity={dark ? 0.95 : sunset ? 0.78 : 1.0} color={t.ambient.color} />
      <hemisphereLight args={[t.hemi.sky, t.hemi.ground, dark ? 0.85 : sunset ? 0.65 : t.hemi.intensity]} />
      <directionalLight
        position={t.sun.position}
        intensity={dark ? 0.45 : t.sun.intensity}
        color={t.sun.color}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <directionalLight position={t.fill.position} intensity={dark ? 0.5 : t.fill.intensity} color={t.fill.color} />
    </>
  );
}
