# BLACKSITE-PHYS-008 — Horizontal aiming at varying elevations

## Status

Complete

## Scope and acceptance

After PHYS-007 approval, project the pointer onto the player's last
grounded plane. Follow ramps, treads and platforms. Hold the reference
through jumps, falls and vaults and update on landing. Keep normalized
horizontal direction, real muzzle height, Rapier hit testing and tracer
height aligned. No pitch adjustment, targeting or enemy projectiles.

## Completion report

Updated game-core player, renderer aim and main input sampling. The fixed
simulation records last grounded foot height before firing. Pointer rays
use that plane and actual muzzle height still determines shot elevation.
Updated main, renderer aim, traversal, vault and hit tests, architecture,
aiming, traversal, roadmap and handoff.

All 205 tests across 30 files, strict TypeScript, both production builds
and git diff --check passed. Existing Vite size warnings remain. Automated
coverage includes camera resize, raised planes, landing-tick shots, tracer
height and synthetic targets at different elevations. Camera follow can
still change aim while moving. Horizontal shots can pass above Crawlers.
Browser feel awaits review.

## Human validation

In Entry, move up the ramp and down the stairs while tracking the cursor.
Stand still on the deck, let the camera settle, hold the cursor steady
and jump while firing. Check for stable direction as shots rise and fall
with muzzle height. Jump down and check the plane changes on landing.
Check normal shots in Combat and elevated shots passing over Crawlers.

Human validation passed. User approved PHYS-008 and authorized the next ticket.
