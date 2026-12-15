# BLACKSITE - Technical Architecture

Version: 0.1
Status: Proposed

## Proposed Technology Stack

| Technology | Responsibility |
|------------|----------------|
| TypeScript | Game simulation and application logic |
| Babylon.js | 3D rendering |
| Vite | Initial development server and build tooling |
| Vitest | Automated unit testing |
| Playwright | Browser integration testing |
| React | Future menus and application interfaces |
| Next.js | Future application shell and backend |
| Supabase | Future authentication and persistence |
| Stripe | Future subscription billing |

The prototype does not require React, Next.js, Supabase,
or Stripe unless explicitly approved.

## Architectural Boundaries

### Game Core

Responsible for:

- Simulation
- Entity state
- Combat
- Movement
- Collision
- Enemy AI
- Time manipulation
- Procedural generation
- Inventory and progression

Game Core should avoid dependencies on rendering frameworks.

### Renderer

Responsible for:

- 3D scene
- Camera
- Meshes
- Lighting
- Animation
- Particle effects
- Visual synchronization

The renderer consumes simulation state.

### Game Content

Data definitions for:

- Weapons
- Enemies
- Rooms
- Items
- Attachments
- Abilities
- Achievements

### Application Interface

Future responsibility for:

- Menus
- Inventory UI
- Account management
- Subscription management

### Persistence

Future responsibility for:

- Authentication
- Character saves
- Inventory persistence
- Subscription entitlements
- Achievement persistence

## Simulation Requirements

Use a fixed simulation timestep where appropriate.

Support separate time domains:

- Real time
- Player simulation time
- Enemy simulation time
- Projectile simulation time
- World simulation time

Bullet-time energy consumption must not be slowed by its
own temporal effect.

## Networking

Real-time gameplay executes locally.

No dedicated simulation server or WebSocket server
is required for the initial game.

## Dependency Policy

Use the minimum dependencies required by the current milestone.

Do not establish speculative infrastructure for future systems.

## Architecture Decisions

Record significant architectural decisions under:

docs/decisions/
