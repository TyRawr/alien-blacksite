# AUDIO-003 — Melee impact

Status: Awaiting Human Validation

Play an effect when a player's melee strike hits an enemy.

melee.ts and encounter.ts report successful contact through the frame.
main.ts plays a cached 180 ms chop through combat-audio.ts and the effects
channel. One cue covers a group hit, including kills. Misses stay silent.

TypeScript and 16 tests passed across combat-audio, melee and main.
With a blade equipped, press F facing away, then hit a Crawler. Listen for
a single impact on contact and check its volume alongside gunfire.
