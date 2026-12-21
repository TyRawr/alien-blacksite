# ART-009 — Actor shadows

Status: Awaiting Human Validation

Show a shadow beneath the player and each live enemy. Follow rendered movement and elevated player landings without affecting gameplay.

shadow.ts adds soft contact shadows to player.ts and enemies.ts. The player
shadow fades with distance from the supporting surface. Enemy shadows follow
the body and are removed with it. TypeScript and 35 focused renderer tests
passed, including scene.test.ts and enemies.test.ts regressions.

Check contrast in Entry and Combat, jumps, ramp alignment and enemy deaths.
The player shadow samples its center and may extend past a ledge.
