# ART-008 — Laboratory walls and furnished cover

Status: Awaiting Human Validation

Style walls and replace orange cover with cabinet benches, lab glassware and office supplies. Preserve traversal and combat geometry.

Implemented paneling, vents, cabinet islands, beakers, tube racks and office stations in
src/renderer/laboratory.ts and scene.ts. Props are decorative and non-pickable.
The yellow vault rail stays clear. No simulation changes.

TypeScript and 30 scene, camera and aim tests passed, including new counter
bounds checks in scene.test.ts across four rotations. Visual acceptance pending.
Deploy with ?fixed=1 and check Entry and Combat for readable props, wall
highlighting, unobstructed doors and vaulting. Headless tests do not verify appearance.

Revision — atmosphere.ts recesses the strip lights into the upper interior
wall faces. TypeScript and all 26 scene and camera tests passed, including
panel placement across four rotations in scene.test.ts. Check the strips
in Entry and Combat from the gameplay camera. Near walls may hide inward-facing lights.

Wall lighting received positive visual feedback. Scale revision in laboratory.ts
reduces lab and office props to 65% around the counter plane. TypeScript and
19 scene tests passed, including height and contact checks in scene.test.ts.
Compare the props with the player beside each Entry bench for visual approval.

Desk height revision — the requested abdomen-level desktops supersede the
original height constraint. room.ts and templates.ts now use 1 unit instead
of 1.5 for both rendered desks and cover. Footprints and vault rail unchanged.
Updated PROCEDURAL_GENERATION.md. TypeScript and 81 focused tests passed,
including shots just above and below a desktop in hits.test.ts. Check the
standing robot beside an Entry desk and fire across it to assess lower cover.

PHYS-011 supersedes the 1-unit height with 0.92 units for jump clearance.
