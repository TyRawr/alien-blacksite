# BLACKSITE-CAM-001 — Gameplay zoom
Status: Awaiting Human Validation

Increase apparent size by 10% without changing the isometric angle.

Updated src/renderer/scene.ts and scene.test.ts for 1.1× orthographic zoom.
423 tests and production build passed. Check visibility near screen edges
during combat and after resizing.

Revision in src/settings.ts and src/settings.test.ts increases Standard
gameplay zoom another 10%. Shared scene zoom clipped room previews in
testing, so preview framing and Wide and Close remain unchanged. All 34
scene, aiming, settings and main tests passed. Check Standard at startup
and after resetting settings.
