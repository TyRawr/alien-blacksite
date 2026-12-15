# BLACKSITE - Project Status

## Current Milestone

Phase 1: Combat Prototype — shared clock and sprint awaiting human validation

## Current State

Entry, Combat and Final share one continuous facility. The HUD tracks
the room and wave. Entry is empty. Combat and Final lock during waves
and stay open once cleared. Defeated enemies can drop health, reserve
ammo or an energy refill. Uncollected drops persist until restart.
Gameplay pauses when the browser loses focus or the tab is hidden.
Surviving Crawlers pursue after a player hit even beyond detection range.
R reloads manually. Firing on empty requests a reload.
Clear both encounters and press E on the eastern pad in Final to extract.
Victory and defeat freeze play and show results with Restart Expedition.

## Mobility

The [shared 60 Hz clock](decisions/ADR-001-shared-simulation-clock.md)
drives gameplay. Hold Shift while moving to [sprint](systems/ENERGY.md).
Speed increases from 5 to 8 units/s. Exhaustion requires a fresh Shift
press. The HUD, pickups and results use Energy and sprint state.

## Planned visual work

[Phase 1A.5 — Atmosphere & Lighting Pass](ROADMAP.md) is in the backlog
between mobility and expedition integration. Tickets 014A–014D cover
lighting, environmental ambience, an aim-following flashlight and
readability. The current prototype still uses its graybox lighting.

## Original approvals

BLACKSITE-002 through BLACKSITE-009 and BLACKSITE-011 through BLACKSITE-019 approved.

## In Progress

BLACKSITE-001 implemented, awaiting human browser validation.
BLACKSITE-010 implemented, awaiting human attack and health review.
BLACKSITE-010A implemented, awaiting human damage response review.
The original BLACKSITE-020 build awaits human validation.
Revised 013 and 014 are implemented and awaiting human validation.
Phase 1B tickets 015 and 017–020 remain open for their own reviews.
Historical approvals do not validate the revised specifications.

## Next Step

Validate 013 and 014 in the browser. After approval, start
[014A — Lighting Foundation Pass](tickets/backlog/BLACKSITE-014A.md).
Complete 014A–014D before Phase 1B. After integration,
play three successful expeditions and at least one defeat. Review
performance and gameplay before deciding whether to enter Phase 2.

## Validated Functionality

Fixed orthographic camera, hemispheric light, graybox room geometry, movement,
mouse aiming, projectile firing, static collisions, enemy damage and pursuit.

## Known Issues

Vite warns that the main bundle exceeds 500 kB minified.

## Blockers

None recorded.

## Current Architectural Decisions

- Single-player game.
- Browser-first prototype.
- TypeScript implementation.
- Babylon.js for rendering.
- Client-side simulation.
- Persistent backend deferred.

## Latest Validation

147 tests in 24 files passed, including three headless wins and five
defeats. Strict TypeScript and production build passed. Browser checks
of sprint feel, collision and combat timing remain pending.
