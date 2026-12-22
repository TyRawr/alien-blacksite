# AUDIO-005 — Enemy death sounds
Status: Awaiting Human Validation

Give each enemy a distinct wet splatter, with variation on repeated kills.
Include death audio in the enemy and boss creation requirements.

Enemy definitions select a death sound. Encounter collects each death
once and main plays it through combat-audio.ts. Crawler and Spitter each
have three cached variations with per-play pitch changes. Updated enemy
creation requirements in ENEMY_AI.md and BOSS_PRODUCTION.md.
98 focused tests, TypeScript and whitespace checks passed. Rendered a
comparison preview. Check levels during group kills and sustained gunfire.
