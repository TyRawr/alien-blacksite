# ADR-001: One simulation clock and Energy-based sprinting

## Status

Accepted and implemented in revised BLACKSITE-013 and BLACKSITE-014. Human review pending.

## Context

The original prototype implemented bullet time through separate time multipliers
for movement, attacks, weapons, projectiles and the world. A player
changing the pace of shared events raises questions about whose clock
governs an impact, cooldown or encounter if multiplayer is added later.
The current game remains local and single-player.

## Options

- Keep independent clocks and define rules for reconciling overlapping effects.
- Slow the entire simulation for everyone, coupling every player to one input.
- Keep one fixed step and make sprint a change in player movement speed.

## Decision

Remove bullet time and time manipulation from the design. Retain the
existing 60 Hz accumulator and advance gameplay from one shared step.
Replace Chronal Energy with generic [Energy](../systems/ENERGY.md).
Shift requests sprint while moving. Change movement speed only and
keep rendering and input sampling independent of gameplay ticks.

## Consequences

Combat events share a time reference. Energy cost and movement can
be checked per player against the same ticks. This simplifies a possible
future multiplayer design without guaranteeing synchronization,
deterministic replay or network readiness. No networking dependencies,
server, protocol or multiplayer work is authorized by this decision.

Players evade threats through positioning. Playtesting must reassess
enemy pressure, cover, collision and recovery pacing. Replace the old
clock controls and affected tests, HUD, pickups and report fields.
Original ticket reports remain historical records.
