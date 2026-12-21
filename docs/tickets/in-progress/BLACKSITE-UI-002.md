# UI-002 — Enemy damage numbers

Status: Awaiting Human Validation

Replace hit cursor changes with white damage values above enemies and red critical hits.

enemies, encounter, projectiles and melee report health lost and critical rolls.
main.ts, renderer/damage-numbers.ts, index.html and hud.css display floating
numbers in place of hit cursor changes. Updated COMBAT.md. TypeScript and
49 focused tests passed, including projectile, melee and label regressions.

Check white normal hits, red criticals and rapid-fire stacking while moving.
Verify melee kills show remaining HP, the crosshair stays steady and the
reload indicator still works. Crowded enemies may overlap visually.
