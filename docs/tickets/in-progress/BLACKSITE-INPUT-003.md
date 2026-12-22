# INPUT-003 — Jump thrusters
Status: Awaiting Human Validation

Reuse the dash exhaust and a quiet jetpack sound for jumps.

Renderer player.ts and robot.ts pulse the twin jets during positive vertical
velocity without changing the jump pose. Main.ts plays the existing jetpack
cue once at takeoff. Updated main.test.ts and COMBAT.md. All 42 focused
tests and TypeScript passed. Check Space for a quiet launch and exhaust
cutoff at the apex. Walking off a ledge and vaulting should stay quiet.
