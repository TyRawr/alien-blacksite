# INPUT-002 — Shift jetpack dash

Status: Awaiting Human Validation

Replace sprint with a discrete Energy-powered dash along movement or facing
when idle. Animate jetpack exhaust and a slight hover with stationary boots.

Implemented in game-core energy, player, encounter, equipment-stats and loot,
main, HUD, index.html, physics probe and the player and robot renderers.
Updated related tests and Energy, traversal, combat, inventory and physics docs.

All 180 focused tests across 19 files passed, along with TypeScript and
git diff --check. Automated criteria passed. Visual feel remains unverified.

Playtest with WASD and arrows while aiming sideways, then tap Shift at rest.
Check 3 units in 0.2 seconds, one 25 Energy charge per burst, no repeat
while held, wall stops, recovery and the HUD. Check both jets pulse, boots
stay still above the floor and walking resumes. Hover is cosmetic on the
default robot. The legacy model has no thrusters.

Visual revision in robot.ts, robot-armor.ts and robot.test.ts uses orange
exhaust at 40% scale and 0.064 units of lift (40% of the original).
All 7 robot tests, TypeScript and whitespace checks passed. Verify the
shorter flames and lower hover in play.

Dash invincibility in player.ts and encounter.ts covers successful movement
ticks only. Updated ENERGY.md and energy and facility tests. All 86 focused
tests passed, including a check for damage returning on tick 13. The 14
energy and facility tests passed again after extra cancellation checks.
TypeScript and whitespace checks passed. Playtest by dashing through a
swipe and a projectile, then taking a hit after landing.

Projectile evasion revision in physics/hits.ts and game-core/enemy-shots.ts
keeps shots moving through the player, including overlaps at dash end.
Updated ENERGY.md and energy and enemy shot tests. All 51 focused tests
and TypeScript passed. Dash across a Spitter shot and verify it continues
behind the robot without hit feedback, then stops at cover.

Enemy pass-through already works with the room-only movement sweep.
Added a regression test in energy.test.ts and documented it in ENERGY.md.
All 52 focused tests and TypeScript passed. Dash through a group of
Crawlers in open space and check for uninterrupted travel.

Removed dash window glow and reduced-motion border from hud.css and
settings.css. All 12 HUD and settings tests passed. Check that dashing
highlights only the ability label in both display modes.

Jetpack sound revision in combat-audio.ts, main.ts, encounter.ts and
combat-audio.test.ts. A successful dash plays one soft 0.22-second whoosh.
All 39 targeted tests and TypeScript passed. Check volume against gunfire
and silence on blocked attempts.
