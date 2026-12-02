# Landing page instructions

For work on `LandingPage.tsx`, `landing.css`, or files under `landing/`:

1. Read [`../../../docs/landing-page-design.md`](../../../docs/landing-page-design.md)
   before proposing or editing implementation.
2. Treat its scope boundaries and approved design decisions as requirements.
   The main Canvas has two isolated worlds (Overview/Misi) with fixed HOME
   yaw/pitch/zoom (K1), mode-switch navigation, and T1 drone transition (scale
   cue during transition only, reduced-motion skips animation). No scroll travel
   handoff. The laboratory is a separate full-screen Canvas in the landing page,
   opened from Tim mode with sidebar pinned left; not `/lab`, dashboard, or
   `AppLayout`. Lab stations remain as approved. Further camera pose, object
   scale, or color changes still require visual review and user agreement.
3. Do not implement visual changes until the user has approved the design
   proposal. If a request would add a Canvas beyond the approved laboratory page
   or alter fixed-camera/no-manual-control behavior, ask first.
4. Keep changes confined to landing-page presentation and directly related
   navigation/camera/drone movement. Do not modify the operational dashboard,
   backend, API, or unrelated pages.
5. Before finishing approved implementation work, verify Overview/Misi mode
   transition (T1 + reduced motion), the full-screen lab with left-edge sidebar,
   and the bottom-center dashboard action visually, then run focused landing
   tests and production build.

These rules apply only to landing-page work; they do not redefine the design
requirements of other pages under `web/src/pages/`.
