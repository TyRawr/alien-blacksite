# VFX-002 — Enemy emergence

Status: Awaiting Human Validation

Give each enemy a liquid pool and a quick rise from the floor in less than one second.

src/renderer/spawn-pool.ts and enemies.ts raise each new enemy over 0.34 s
from a crimson or violet puddle. Six droplets splash outward. The effect
clears at 0.65 s or on removal/reset. Damage or attack windup immediately
reveals the enemy. Combat, collision and targeting remain active throughout.

TypeScript and 18 focused tests passed, including enemies.test.ts checks
for timing, waves, early combat and cleanup. Watch Combat and Final waves
for splash visibility and check that moving enemies emerge cleanly.
Headless checks do not establish visual quality.

Timing revision supersedes the original sub-second target. Doubled all
spawn-pool.ts timings to a 0.68 s rise and 1.3 s total. Early combat still
reveals enemies. TypeScript and 8 enemy and blood tests passed, including
the updated cleanup boundary in enemies.test.ts. Review the slower wave entrance.
