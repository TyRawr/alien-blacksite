# AUDIO-006 — Low player melee whoosh
Status: Awaiting Human Validation

Play one low whoosh per player swing, including misses.

Encounter signals each resolved strike to main.ts. combat-audio.ts plays a
cached 200 ms filtered sweep alongside the separate impact cue. Updated
COMBAT.md and audio and melee tests. All 30 focused tests, TypeScript and
whitespace checks passed. Compare F in open space and against an enemy
to check the bass level and impact clarity.
