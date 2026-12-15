# Bullet Time System

Status: Not implemented

## Design

The player consumes Chronal Energy to slow enemies,
environmental hazards, and eligible projectiles.

## Initial Balance

| Property | Value |
|----------|-------|
| Maximum energy | 100 |
| Activation requirement | 20 |
| Consumption per second | 20 |
| Regeneration per second | 8 |
| Regeneration delay | 2 seconds |
| Enemy time scale | 0.25 |
| Player movement scale | 0.85 |
| Player fire rate scale | 0.60 |
| Player reload scale | 0.75 |

Values are provisional and require playtesting.

## Constraints

- Energy consumption uses unscaled simulation time.
- Energy regeneration is disabled during activation.
- Paused gameplay must not consume energy.
- Entity time scales must be independently configurable.

## Implementation

To be documented during development.
