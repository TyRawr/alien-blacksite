# BLACKSITE-BOSS-019 — Turtle-tops / Arena and expedition integration

## Status

Backlog

## Dependencies

[BLACKSITE-BOSS-018](BLACKSITE-BOSS-018.md)

## Objective and requirements

Choose the first encounter location and required or optional status before wiring it into a floor. Use the dimensions from [BOSS-002](BLACKSITE-BOSS-002.md) for a larger dedicated arena. Add arena lighting, environmental effects and a gradual camera zoom-out on entry. Define entry, spawn positions, arena locks, boss health display, defeat, rewards and exit behavior.

Use the [boss production guide](../../BOSS_PRODUCTION.md) and [Turtle-tops reference](../../TURTLE_TOPS.md).

## Acceptance criteria and validation

- [ ] Verify the arena accepts the chosen 8–10 unit envelope and rejects geometry above it. Confirm regular rooms still reject heights above 4 units.
- [ ] Verify cursor aim through the zoom transition, readable warning cues under arena lighting and restoration of normal framing and effects on exit or restart.
- [ ] Validate footprint, camera, approach routes and safe spawn space on representative seeds and rotations. Preserve deterministic generation and existing progression rules.
- [ ] Test victory, player defeat, restart, re-entry, floor transition and extraction as applicable. Verify rewards occur once and no gate stays locked after victory.
- [ ] Run targeted checks for the affected behavior and record an in-game review with reproduction steps.
