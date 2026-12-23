# ART-010 — Wall displacement maps

**Status** Awaiting Human Validation

Add subtle depth and texture to laboratory walls while preserving collision and sightlines.

## Implementation and validation

- src/renderer/laboratory.ts uses a shared procedural height map on both broad faces of each bay. Inset borders and paired grooves add 480 triangles per bay within the existing wall mesh. Simulation and trim are unchanged.
- src/renderer/scene.test.ts checks recess depth levels and outward normals in both orientations. Scene and aim tests passed (30/30). Scoped strict TypeScript and git diff --check passed.
- Projectile tests passed 4/5. The spitter windup eye material mismatch also fails with the original laboratory.ts (expected crawler-charge, received spitter-venom). Outside ART-010.
- Visual acceptance and frame rate remain unverified. Play with ?fixed=1, inspect both wall directions at normal and close zoom, and move the flashlight across the panels. Check for visible shallow relief, stable trim and vents, and smooth movement in a large room.
