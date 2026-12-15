# BLACKSITE-PHYS-004 — 3D projectile and melee hits

## Status

Complete

## Scope and acceptance

After approved PHYS-003, use Rapier for muzzle clearance, swept projectile
segments, nearest enemy or cover impact and melee obstruction. Check 3D
reach at windup and impact. Preserve grounded range, damage, timing,
aggression, gate behavior and lethal interruptions on the shared tick.
Keep aim horizontal. Gravity and jumping belong to PHYS-005.

## Completion report

Rapier checks cover, enemy cylinders and melee sight on the shared tick.
Shots retain launch height. Gates close before firing and reopen on clear.
Updated physics queries, actor positions, encounter, projectiles, attacks,
projectile renderer, tests and related design and handoff documents.

Automated acceptance passed. All 173 tests passed across 28 files.
Strict TypeScript, game and probe builds passed with Vite size warnings.
Targets are sampled after pursuit each tick. Vertical cases use synthetic
poses until traversal exists.

### Human validation

Run `npm run dev`. Check close cover and locked doors stop shots,
four hits defeat a Crawler, and dodging during gold windup avoids damage.
Confirm melee cannot reach through walls. After approval, scope PHYS-005.

Human validation approved by the user on 2026-12-15. PHYS-005 authorized.
