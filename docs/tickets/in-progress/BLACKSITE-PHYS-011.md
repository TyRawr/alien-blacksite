# PHYS-011 — Jump onto cabinets

Status: Awaiting Human Validation

Support ordinary jumps onto furnished cabinets, standing and walking off.
Keep walls, gates and the vault rail unchanged. Depends on ART-008 desk height.

room.ts and templates.ts mark cabinets walkable at 0.92 units for full jump
clearance checked by validate-room.ts. room-colliders.ts and movement.ts use
the existing player terrain sweeps. Enemy routes and vault rules unchanged.
Updated traversal and generation specs. TypeScript and 97 focused tests passed,
including templates, hits and traversal regressions.

In Entry, press Space while moving into a cabinet, stop on top, jump again,
then walk off. Confirm shots clear the top. Props can overlap boots.
