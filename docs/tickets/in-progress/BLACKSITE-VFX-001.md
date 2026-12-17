# BLACKSITE-VFX-001 — Enemy blood effects
Status: Awaiting Human Validation

Add enemy hit particles and varied floor splatters, including purple Spitter blood.

Added renderer/blood.ts and integrated it with renderer/enemies.ts, main.ts
and the encounter's read-only solids list. Hits scatter droplets and deaths
add spreading pools. Seeded variation and colors distinguish individual
Crawlers and Spitters. One thin-instance batch recycles the oldest marks
after 1,024 droplets and resets with deployment or floor changes.
Effects use the enemy floor height and planar blockers. They do not paint
wall faces or wrap around steps.

16 focused tests passed across blood, enemy and projectile rendering and
client lifecycle. Type and diff checks passed. GPU appearance awaits review.
Shoot and melee both types near walls. Check spray, pool shape, colors,
loot visibility, persistence when revisiting and cleanup after restart.
