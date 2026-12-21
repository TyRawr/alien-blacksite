# UI-001 — Reload feedback

Status: Awaiting Human Validation

Replace the aiming cursor with a loading spiral during reload and distinguish sidearm and rifle reloads by sound.

main.ts uses the current reload timer to animate an amber spiral from
reload-cursor.ts and trigger release and seating sounds in combat-audio.ts.
The pistol uses higher, quicker clicks than the rifle. The cursor follows
crosshair size and restores normal styling on cancellation, completion or pause.

TypeScript and 43 tests passed across main, reload-cursor, combat-audio,
settings, loadout and projectiles. Browser appearance and sound need review.
Try R after firing each gun, fire on empty with reserve ammo, and pause
or switch weapons mid-reload. Check cursor restoration and sound timing.

Cursor revision — reload-cursor.ts replaces the spiral with a 45% opaque
amber ring and a solid dot orbiting twice per reload. TypeScript and 8 tests
passed in reload-cursor.test.ts and main.test.ts. Check visibility against
light and dark surfaces during a reload.

Color revision — reload-cursor.ts uses the crosshair blue (#8bdeff) for both ring and dot. All three reload-cursor.test.ts size checks passed. Compare colors in-game while reloading.
