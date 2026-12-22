# VFX-007 — Alien teleport arrival
Status: Awaiting Human Validation

Replace the liquid emergence with a translucent cyan-green beam and a
noise-masked reveal with a luminous edge. Preserve wave clearance and timing.

Supersedes VFX-002 presentation. Renderer teleport.ts replaces spawn-pool.ts.
Enemies.ts applies a shared material mask to both species and their eyes.
A 0.68-second reveal shares timing with waves and pursuit. The column fades
by 1.3 seconds. Damage reveals the target immediately.

Check both species on the fixed map, interrupt one arrival with gunfire,
and restart mid-wave. Verify trim visibility against bright and dark floors.

48 focused tests, production build including TypeScript and whitespace checks
passed. Standalone GLES compilation and linking passed for the beam and
masked fragment snippet. Browser appearance remains unverified.

Revision — waves.ts delays one enemy per three by 0.6 seconds. Teleport.ts
uses one noise layer, 16 soft strands and one steady ring. Updated wave,
population, expedition and client tests and ENEMY_AI.md. 54 tests, TypeScript,
standalone shader compilation and linking and whitespace checks passed.
Watch the first fixed wave for two beams followed by one. Check readability
and pacing in a larger wave. Visual review remains pending.
