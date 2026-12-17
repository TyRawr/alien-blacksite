# BLACKSITE-ART-006 — Taller walls and player visibility
Status: Awaiting Human Validation

Raise walls and highlight the player where walls block the camera.

room.ts and templates.ts set perimeter walls and gates to 2.40 units.
Updated scene.ts, atmosphere.ts, player.ts, main.ts and player-highlight.ts
for stencil-masked cyan Fresnel shading of hidden player geometry. Preview
framing centers the taller room. Gameplay zoom and interior cover are unchanged.
Updated PHYSICS.md and physics-probe/probe.ts for elevated shots hitting walls.

92 targeted tests passed across 12 files including scene, room-colliders,
physics probe and restart coverage. Production build passed with chunk size
warning. NullEngine verifies pass dispatch and shader settings only.

Check actual GPU output near the east and south walls, corners and locked
gates. Walk and jump behind a wall, then step clear. Confirm the hidden
silhouette follows the pose, visible armor stays normal and door openings
do not highlight the player. Check high shots stop at the taller walls.
