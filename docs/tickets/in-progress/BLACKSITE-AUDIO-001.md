# BLACKSITE-AUDIO-001 — Crawler attack sound
Status: Awaiting Human Validation

Play an original sound at the Crawler strike or projectile release.

attacks.ts and encounter.ts signal swipes (including misses) and ranged
releases once per rendered frame. main.ts plays a synthesized swish and
growl through combat-audio.ts, which replaces pistol-audio.ts and shares
its browser context. Deployment unlocks sound before the first shot.

21 targeted tests passed across combat audio, attacks, encounter and main.
Type check and diff check passed. Listen in game before firing, dodge a
swipe and check ranged release and group volume against the pistol.

## Volume revision

Reduced Crawler attack gain to 75% in combat-audio.ts. Pistol unchanged.
Focused combat-audio.test.ts passed. Check the balance against pistol fire.

## Duration revision

Shortened the base sound from 320 to 240 ms and tightened decay in combat-audio.ts. Focused combat-audio.test.ts passed. Listen for a quick swipe at the existing volume.

## Tone revision

Added a smooth 20 ms fade-in and 1.8 kHz low-pass filter in combat-audio.ts. Focused combat-audio.test.ts passed including the onset check. Listen for any remaining pop during swipes.
