# BLACKSITE-001: Initialize Project

## Status

Backlog

## Objective

Establish the smallest functional TypeScript and Babylon.js
browser application for the BLACKSITE combat prototype.

## Dependencies

None.

## Relevant Documentation

- AGENTS.md
- docs/ARCHITECTURE.md
- docs/PROJECT_STATUS.md
- docs/ROADMAP.md

## Requirements

- Initialize a TypeScript project using Vite.
- Enable strict TypeScript checking.
- Install Babylon.js core dependencies.
- Configure an appropriate testing framework.
- Establish minimal game-core and renderer directories.
- Create a browser entry point.
- Render a basic Babylon.js scene containing:
  - A camera
  - A light
  - A ground plane
  - A primitive mesh
- Support local development with npm run dev.
- Support production builds with npm run build.
- Support automated tests with npm test.
- Create a project README with startup instructions.
- Create an appropriate .gitignore.

## Out of Scope

- Player movement
- Isometric camera implementation
- Combat
- Enemy AI
- Procedural generation
- React
- Next.js
- Supabase
- Stripe
- Docker infrastructure
- Production artwork
- Deployment

## Acceptance Criteria

- [ ] Dependencies install successfully.
- [ ] npm run dev starts the local development server.
- [ ] A basic scene renders in the browser.
- [ ] npm run build completes successfully.
- [ ] npm test completes successfully.
- [ ] TypeScript strict mode is enabled.
- [ ] Game logic and rendering directories are separated.
- [ ] README documents startup and validation commands.
- [ ] PROJECT_STATUS.md reflects actual implementation.
- [ ] No out-of-scope systems are introduced.

## Human Validation

Open the local development URL.

Verify that the Babylon.js scene renders and that the
browser console contains no unexpected runtime errors.

## Implementation Notes

Pending.

## Completion Report

Pending.
