# AUDIO-008 — Preparation and raid music
Status: Awaiting Human Validation

Organize the supplied exploration MP3, loop it during preparation and raids,
restart on deployment and connect independent volume controls in Settings.

Moved the original ElevenLabs MP3 to src/audio/music/exploration/dark-sci-fi.mp3.
main.ts loops one media element and restarts it on deployment. combat-audio.ts
routes menu and raid playback separately. settings.ts defaults each to 35%.
README.md documents playback and asset organization.

All 15 focused tests in main, settings and combat-audio passed. The production
build passed with the existing chunk warning. The emitted track matches the
original byte for byte. Live listening is pending.

Check preparation playback after a gesture, adjust each volume independently,
deploy and restart, then listen across a floor change and a full loop.
