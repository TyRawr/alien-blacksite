# BLACKSITE-ART-004 — Spitter presentation
Status: Awaiting Human Validation

Distinguish the existing ranged Crawler with original geometry, texture,
motion and sound. Preserve ranged combat mechanics.

Renderer changes in spitter.ts, crawler.ts, enemies.ts and projectiles.ts
add a four-legged Spitter with mottled skin, pulsing sacs, spout recoil
and glossy pale green spit with a trailing bead. Replaced the neon streak
at user request. Updated attacks.ts, encounter.ts, main.ts and combat-audio.ts
to separate swipe and spit cues. Updated ENEMY_AI.md. Combat rules unchanged.

29 focused tests passed across rendering, attacks, encounter, audio and startup.
All four projectile tests passed again after the droplet revision. Type check
and diff check passed. In-game appearance and sound await review.

In Combat wave one, compare the Spitter to melee Crawlers. Watch charge,
release and recoil, listen for the bubbling hiss and check spit visibility
in dim areas. Confirm the swipe still has its own sound.
