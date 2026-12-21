# VFX-005 — Wall cap flicker
Status: Awaiting Human Validation

Investigate flickering wall tops and eliminate overlapping visible faces.

Recessed the wall core below the steel cap and the steel trim behind the
mint strip in renderer/laboratory.ts. Wall bounds and collision are unchanged.
The new scene.test.ts regression failed on the old mesh. All 29 scene and
aim tests, TypeScript and whitespace checks passed after the fix.
Check wall tops and upper strips while moving and aiming in both directions.
On-screen appearance remains unverified.
