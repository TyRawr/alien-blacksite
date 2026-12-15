# BLACKSITE - Agent Instructions

## Project Overview

BLACKSITE is a single-player, isometric, science-fiction
roguelite RPG shooter featuring procedural environments,
Energy-based sprinting, equipment customization, and persistent
character progression.

## Required Reading

Before implementing a ticket, read:

- docs/PROJECT_STATUS.md
- docs/ARCHITECTURE.md
- docs/ROADMAP.md
- The assigned development ticket
- Relevant documentation under docs/systems/

Consult GAME_DESIGN.md when gameplay requirements are unclear.

Do not load unrelated documentation or source files unnecessarily.

## Development Workflow

1. Read the assigned ticket.
2. Review relevant architecture and existing implementation.
3. Identify dependencies and constraints.
4. Implement the smallest complete solution.
5. Write or update relevant tests.
6. Run tests, linting, and applicable build checks.
7. Review the implementation against acceptance criteria.
8. Update relevant system documentation.
9. Update PROJECT_STATUS.md.
10. Report results and outstanding issues.
11. Await human approval before starting another ticket.

## Architectural Principles

- Use TypeScript with strict type checking.
- Separate game simulation from rendering.
- Keep gameplay content data-driven.
- Avoid premature abstractions.
- Prefer small, independently testable systems.
- Do not introduce dependencies without justification.
- Keep real-time gameplay client-side.
- Preserve one shared 60 Hz fixed simulation step for all gameplay.
- Apply sprint to player movement speed only. Follow docs/systems/ENERGY.md.
- Multiplayer is a future possibility. Do not add networking infrastructure
  or dependencies for it without a separate approved task.
- Do not introduce backend calls into the game loop.
- Preserve deterministic procedural generation.
- Treat game state and rendering state separately.

## Scope Management

Implement only the assigned ticket.

Do not implement unrelated features, perform large-scale
refactoring, or change architectural decisions without approval.

The initial milestone is a playable combat prototype.

Authentication, Supabase, subscriptions, advanced inventory,
and persistent progression are explicitly deferred.

## Security

- Never expose secrets or credentials.
- Never commit .env files containing secrets.
- Do not access directories outside the project without approval.
- Do not install global dependencies without approval.
- Do not execute privileged commands.
- Do not push to remote repositories without approval.
- Treat existing sandbox permissions as authoritative.

## Documentation

Documentation must reflect the actual implementation.

Do not mark incomplete functionality as complete.

Record significant architectural decisions under docs/decisions/.

Keep PROJECT_STATUS.md concise and current.
Distinguish approved design from implemented behavior. Preserve previous
completion reports as historical records when revising ticket requirements.

## Completion Report

Every completed ticket must include:

- Summary of implementation
- Files created or modified
- Tests executed
- Test results
- Acceptance criteria status
- Known limitations
- Required human validation
- Recommended next ticket
