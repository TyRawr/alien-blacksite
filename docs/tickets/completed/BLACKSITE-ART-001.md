# BLACKSITE-ART-001 — Robot player preview

## Status

Complete

## Objective

Compare an original animated and textured industrial robot against the current player.
Use the vault obstacle and supply crate as visual references. Keep the default player
and simulation intact. No external generation service is required.

## Validation

- [x] Check idle, movement, aiming, equipment changes and reset.
- [x] Compare silhouettes at normal gameplay zoom and review the textures up close.

## Preview and results

[Animation](../../previews/robot.webp) · [Idle](../../previews/robot-idle.png) ·
[Rear](../../previews/robot-rear.png) · [Gameplay](../../previews/robot-gameplay.png)

Use `?fixed=1&robot=1` and deploy. Compare with `?fixed=1` on its own.
Circle a target, run backward, sprint, jump, vault and switch between slots
3 and 4. Check stride transitions, hand alignment and visibility by the crate.

The player view in src/renderer/player.ts loads robot.ts and robot-armor.ts
on request. The articulated model, procedural paint and animations run in
Babylon.js. The pistol is the existing prop. The simulation and default
Meshy model are unchanged. The prototype uses rigid joints and approximate
foot placement. Review sliding on slopes and during sharp turns. The
close-ups use a separate camera and staged movement.

robot.test.ts checks movement, idle, pause, airborne pose, reset, aim and
equipment. All 412 tests and both builds passed with existing chunk warnings.
Chromium rendered the preview and fixed map. Human review is pending.

The player approved the robot design and requested it as the default.
[ART-002](../in-progress/BLACKSITE-ART-002.md) tracks that change and visible equipment.
