# SPAWN-001 — Enemy spawn clearance
Status: Awaiting Human Validation

Keep wave spawns at least three horizontal units from the current player.

Updated waves.ts, waves.test.ts and ENEMY_AI.md. All 37 focused tests passed,
including the exact boundary and an entirely blocked wave. Stand near a spawn
point between waves, then move away and check that pending enemies can arrive.

Playtest revision — enemies could pursue during the rise and appear on top of the player.

Reproduced a Crawler closing from 3 to 1.19 units during emergence.
Waves now check both player positions. Enemies and pursuit share the
rise duration with spawn-pool.ts. Updated wave and shared-clock tests.
72 focused tests, TypeScript and whitespace checks passed. Watch a wave
without firing, then hit a rising enemy to verify early reveal.
