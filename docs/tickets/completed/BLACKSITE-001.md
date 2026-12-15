# BLACKSITE-001: Initialize Project

## Status

Complete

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

- [x] Dependencies install successfully.
- [x] npm run dev starts the local development server.
- [x] A basic scene renders in the browser.
- [x] npm run build completes successfully.
- [x] npm test completes successfully.
- [x] TypeScript strict mode is enabled.
- [x] Game logic and rendering directories are separated.
- [x] README documents startup and validation commands.
- [x] PROJECT_STATUS.md reflects actual implementation.
- [x] No out-of-scope systems are introduced.

## Human Validation

Open the local development URL.

Verify that the Babylon.js scene renders and that the
browser console contains no unexpected runtime errors.

## Implementation Notes

The Vite entry point calls a standalone Babylon.js scene factory.
The existing .gitignore covers generated files and local configuration.

## Completion Report

Dependency installation, local startup, the Vitest scene test and strict
production build passed. Headless Chromium displayed the orange cube and
ground with no unexpected console errors. Vite reported a non-blocking
chunk size warning. Manual browser validation remains pending.

## Human validation

The user reviewed and approved ticket 001. This resolves the pending
review in the original completion report.
