# AUDIO-007 — Teleport and transition audio
Status: Awaiting Human Validation

Give each teleport group a cue and document sound as a requirement for transitions.

Renderer enemies.ts reports new beams to main.ts. Combat audio caches a
two-tone sweep and plays it once per arriving group through Gameplay & VFX.
GAME_DESIGN.md, COMBAT.md, ENEMY_AI.md and BOSS_PRODUCTION.md document
the requirement. Audio and renderer tests cover reuse and staggered arrivals.
32 focused tests and TypeScript passed. Listen for two cues in the first
fixed wave and check mute, pause and restart. Listening review pending.
