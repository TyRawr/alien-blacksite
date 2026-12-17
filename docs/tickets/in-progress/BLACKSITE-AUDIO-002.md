# BLACKSITE-AUDIO-002 — Bullet impact sounds
Status: Awaiting Human Validation

Add subtle, distinct audio for bullets hitting hard surfaces and enemies.

projectiles.ts and encounter.ts report surface and enemy contacts.
main.ts plays each kind once per frame through combat-audio.ts. Walls,
floors and cover share a 90 ms tap. Enemies use a 150 ms damp thud.
24 targeted tests passed across projectiles, combat audio and main.
Type and diff checks passed. Listen with pistol and rifle against a wall
and both enemy types, checking volume under rapid fire.

## Wall tone revision

Replaced both ringing tones with a low knock and filtered noise in combat-audio.ts. Focused combat-audio.test.ts passed including the onset check. Listen for metallic ringing during rapid fire.
