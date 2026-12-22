# BLACKSITE-DEBUG-001 — Live hitboxes

Awaiting Human Validation

Added opt-in actor outlines, room solids, closed gates and player melee in
src/renderer/hitboxes.ts and src/main.ts. The attack revision adds full-height
melee, flame pulse rays, projectile segments, blast radii and Crawler reach.
README.md lists colors. Enemy bodies are magenta and attacks are red.

All seven tests in src/main.test.ts and src/renderer/hitboxes.test.ts passed,
along with TypeScript and git diff checks. Browser appearance remains unverified.

Load ?fixed=1&cheat=1&hitboxes=1, jump, swing, fire at cover and dodge a
Crawler. Check the dim red windup and bright swipe, magenta body alignment,
flame ray clipping and gate removal. Reload without hitboxes to check cleanup.
Melee and blast outlines show potential reach before cover checks. Brief
strike and explosion displays can outlast instantaneous damage.
