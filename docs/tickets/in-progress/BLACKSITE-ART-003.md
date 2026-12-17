# BLACKSITE-ART-003 — Crawler art
Status: Awaiting Human Validation

Replace the placeholder with an original frightening textured and animated
Crawler. Preserve proportions, hit feedback, attack warnings and combat rules.

Implemented procedural shell, skin, teeth, eyes and alternating leg groups
in src/renderer/crawler.ts. src/renderer/enemies.ts and src/main.ts handle
facing, breathing, pursuit and attack poses. Gameplay and collider unchanged.
Decorative legs extend past the core radius.

Updated src/renderer/enemies.test.ts for movement, texture, jaw and cleanup.
415 tests passed with four workers after a concurrent build and test run
timed out in client startup. Production build passed with chunk size warning.
Automated feedback and bounds checks passed. Visual acceptance pending.

Run npm run dev and enter ?fixed=1. Check silhouette and footing in the
flashlight, chase around a corner, watch the jaw open and snap, then shoot
and kill a Crawler. Check gold melee and purple ranged warnings in combat.

## Swipe and silhouette revision

Requested after initial review. Updated crawler.ts and enemies.ts with a
tapered plated body, tail and hooked arms. A raised claw sweeps through
the hit check and settles during recovery. Only the eyes and dorsal markings
signal windup. Damage flash and simulation are unchanged. Updated ENEMY_AI.md,
enemies.test.ts and projectiles.test.ts. All 415 tests and production build
passed with a bundle size warning. Visual review pending.

In ?fixed=1, stand in reach, then dodge the next swipe. Check anticipation,
contact, follow-through and readability at game zoom. Check violet markings
on a ranged Crawler. Tail and claws extend outside the unchanged collider.

## Attack facing correction

Playtesting revealed attacks facing the old spawn after deployment.
main.ts and renderer/enemies.ts now use the rendered player position
across player resets. Added multi-direction reset and strafing coverage
in renderer/enemies.test.ts. All 416 tests and production build passed.
Verify by circling two attackers after deployment and again after restart.
