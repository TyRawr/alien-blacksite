# WPN-009 — Flamethrower
Status: Awaiting Human Validation

Add a low-poly flamethrower, weapon UI and sounds with a modest stacking burn.

Implemented in game-core flames, projectiles, encounter, items and market.
Renderer changes cover flamethrower, flames, robot equipment, gear and
enemies. Updated main, HUD, combat audio, item art, preparation panel and
stat display. COMBAT.md records the initial balance and burn timing.

148 focused tests across 21 files, TypeScript and production build passed.
Vite warned about large bundles. Live visual, audio and balance review pending.

Equip the free stash weapon in either primary slot. Hold fire across a group
and near a corner. Check the pilot light, pressure sound, cover clipping and
fuel count. Release or switch and watch the burn finish. Press R to check
the tank reload. Compare one tap with sustained fire.

Revised game-core flames and projectiles, renderer flames, their tests,
preparation preview test and COMBAT.md. Reach increased to 6.5 units.
Soft glowing volumes curl and rise through the cone, building over 0.3 s
and fading for 0.4 s after release. Direct damage still uses full range
immediately and stops on release. Existing burns continue.
87 focused tests and production build passed. Vite warned about bundle
size. Check the shader on a live GPU, especially during taps and turns.

Visual momentum revision in main.ts and renderer/flames.ts follows the
displayed muzzle and progressively delays the outer jet through turns.
Release leaves the fading plume independent of later turns. No simulation
changes. Added a turn regression in renderer/flames.test.ts. All 18
focused tests and TypeScript passed. Sweep through a rapid turn and
release while moving to check the bend and tail in play.

Enemy burn revision in renderer/flames.ts and flames.test.ts replaces the
spiral with independent flames that swell, rise and respawn at new points.
All 14 flame tests, TypeScript and whitespace checks passed. Check multiple
burning enemies for varied movement and visibility during play.

Audio revision in combat-audio.ts and main.ts replaces fuel pulse sounds
with a crossfaded three-second loop. Gain follows the stream buildup and
release. Added a sustained playback test in combat-audio.test.ts.
All 28 focused tests and TypeScript passed. A four-second preview covers
the loop boundary. Check sustained fire, release and pause in the game.

Removed the high-frequency layers in combat-audio.ts, applied three low-pass
stages and reduced firing gain to 75%. Updated combat-audio.test.ts. All five
audio tests and TypeScript passed. Check the revised roar against other weapons.
