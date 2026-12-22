# VFX-006 — Enemy attack anticipation
Status: Awaiting Human Validation

Fade enemy bodies to white over the final half-second of attack windup.

Updated renderer/enemies.ts, enemies.test.ts and COMBAT.md. Each enemy
uses an independent white overlay. Direct hit flashes take priority.
All 37 focused tests, TypeScript and whitespace checks passed.
Check the 0.4-second Crawler swipe and final 0.5 seconds of Spitter
windup during play. Live visual review is pending.

Revision in enemies.ts, enemies.test.ts and COMBAT.md uses exponential
brightening capped at 90% on the final windup tick. All 8 enemy renderer
tests and TypeScript passed. Check model detail just before release.

Crawler swipe revision shares the player slash texture in renderer/slash.ts
and player.ts. Renderer enemies.ts attaches a half-size streak to the claw.
Game-core attacks.ts, enemies.ts and pursuit.ts move the Crawler up to
0.5 units in 0.1 seconds after the hit check. Walls constrain the step.
Spitters stay planted. Updated renderer enemy tests and core attack tests.

All 108 focused tests, TypeScript and whitespace checks passed. Check the
streak and step in open space and against cover. Visual review pending.

Moving hit revision in attacks.ts, enemies.ts and attacks.test.ts checks the
first two lunge ticks on a miss. Verify one hit per swipe and evasion through
contact. All 87 focused tests and TypeScript passed.
