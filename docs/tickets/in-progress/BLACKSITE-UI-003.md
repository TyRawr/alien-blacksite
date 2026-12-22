# UI-003 — Frame rate display
Status: Awaiting Human Validation

Display render FPS in the lower-right combat HUD.

index.html and hud.css place FPS beside dash status. main.ts reads Babylon
render FPS every 500 ms. Updated main.test.ts and corrected hud.test.ts
for staggered arrivals. All 14 focused tests, TypeScript and whitespace
checks passed. Check readability at different HUD scales with hints off.
