# BLACKSITE-CAM-001 — Gameplay zoom
Status: Awaiting Human Validation

Increase apparent size by 10% without changing the isometric angle.

Updated src/renderer/scene.ts and scene.test.ts for 1.1× orthographic zoom.
423 tests and production build passed. Check visibility near screen edges
during combat and after resizing.
