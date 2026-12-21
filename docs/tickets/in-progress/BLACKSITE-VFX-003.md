# VFX-003 — Melee slash sprite

Status: Awaiting Human Validation

Replace the wireframe melee indicator with directional motion streaks
that follow the attack sector and weapon reach.

Updated renderer/player.ts, game-core/melee.ts, renderer/scene.test.ts
and systems/COMBAT.md. A reusable transparent sprite follows the strike
snapshot and fades over the existing 0.15 seconds. Combat rules unchanged.
All 42 focused tests, TypeScript and whitespace checks passed.
Check F in several directions with different reach values and while jumping.
Confirm the streaks read clearly without a sector outline.

Reach revision in melee.ts, melee.test.ts and COMBAT.md expands the shared
strike and sprite to 103.5° and 3 base units. Blade bonuses still scale reach.
All 47 focused tests and TypeScript passed. Check the slash against enemies
at the edge of the wider swing in play.

Latest tuning in melee.ts, melee.test.ts and COMBAT.md sets the base radius
to 2 units and arc to 105°. All 47 focused tests passed. Check sprite
alignment at the new limits in play.
