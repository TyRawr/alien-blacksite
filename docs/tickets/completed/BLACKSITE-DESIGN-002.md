# BLACKSITE-DESIGN-002: Constrained 3D Design Migration

## Status

Complete

## Objective

Integrate the approved constrained 3D gameplay direction
into existing project documentation and the roadmap.

Preserve prior design decisions and completed work.

This ticket is documentation-only.

## Required Reading

- AGENTS.md
- docs/GAME_DESIGN.md
- docs/ARCHITECTURE.md
- docs/ROADMAP.md
- docs/PROJECT_STATUS.md
- docs/decisions/ADR-002-CONSTRAINED-3D.md
- docs/systems/PHYSICS.md
- docs/systems/TRAVERSAL.md
- docs/systems/AIMING.md
- docs/systems/FLOOR_GENERATION.md

Read other relevant system documentation as necessary.

## Requirements

### Documentation Reconciliation

Update existing active documentation to reflect:

- Continued use of Babylon.js.
- Preferred future adoption of Rapier 3D.
- Shared 60 Hz simulation clock.
- Constrained three-dimensional gameplay.
- Horizontal player aiming.
- Real three-dimensional hit detection.
- Discrete facility floors.
- Grid-based room placement.
- Authored verticality inside rooms.
- Jumping and contextual vaulting.
- Potential future cooperative multiplayer.

Distinguish planned functionality from implemented
functionality.

Do not claim Rapier is already installed or operational.

### Roadmap

Preserve the existing development sequence.

The intended sequence is:

Phase 1:
- Original combat prototype.

Phase 1A:
- Energy and sprint migration.

Phase 1A.5:
- Atmosphere, lighting and flashlight.

Phase 1A.6:
- 3D physics and constrained traversal.

Phase 1B:
- Regression testing and balancing.

Phase 2:
- Grid-based procedural floor generation.

Phase 3:
- Inventory and weapon customization.

Phase 4:
- Persistent RPG progression and Supabase.

Phase 5:
- Content and presentation.

Phase 6:
- Commercial launch.

Future:
- Potential cooperative multiplayer.

Preserve the existing ticket IDs and completed history.

Do not reopen completed tickets merely to change
historical descriptions.

### Rendering Policy

Preserve the Babylon.js-first rendering strategy.

No custom shaders are required for the initial
atmosphere and flashlight phase.

Do not make the atmosphere phase depend on Rapier.

### Phase 1A.6 Planning

Add the following provisional roadmap items:

PHYS-001:
Rapier 3D integration proof of concept.

PHYS-002:
Static 3D room colliders.

PHYS-003:
Player and enemy character movement migration.

PHYS-004:
3D projectile and melee hit detection.

PHYS-005:
Gravity, grounding and jumping.

PHYS-006:
Platforms, ramps and stairs.

PHYS-007:
Contextual vaulting.

PHYS-008:
Horizontal aiming at varying elevations.

PHYS-009:
Jumpable enemy projectile prototype.

PHYS-010:
Regression testing and superseded collision cleanup.

Do not create detailed implementation tickets for
all ten items yet.

PHYS-001 must validate the proposed dependency before
the remaining migration is finalized.

### Phase 2 Planning

Update procedural generation documentation to support:

- Discrete floors.
- Grid occupancy.
- Standardized room footprints.
- Compatible door sockets.
- Explicit floor transitions.
- Bounded vertical room envelopes.
- Deterministic generation.
- Connectivity and traversal validation.

Do not require arbitrary three-dimensional generation.

### Existing Source Compatibility

Inspect the current implementation sufficiently to
identify conflicts with the new design direction.

Report affected systems and likely migration risks.

Do not modify source code.

### Agent Instructions

Update AGENTS.md where appropriate.

Document the policy of preferring existing engine and
library capabilities over custom general-purpose
implementations.

Keep global agent instructions concise.

Reference dedicated system specifications instead of
duplicating their complete contents.

## Out of Scope

- Installing Rapier.
- Implementing physics.
- Implementing jumping.
- Implementing vaulting.
- Implementing procedural generation.
- Implementing multiplayer.
- Rewriting existing gameplay.
- Changing dependencies.
- Changing build configuration.
- Rewriting completed ticket reports.

## Acceptance Criteria

- [x] Active architecture documents reflect ADR-002.
- [x] New system documents are referenced appropriately.
- [x] Roadmap includes Phase 1A.6.
- [x] Atmosphere and flashlight remain before physics.
- [x] Phase 2 describes discrete floor generation.
- [x] Planned features are distinguished from implemented features.
- [x] Completed ticket history remains unchanged.
- [x] No gameplay source code is modified.
- [x] No dependencies are installed.
- [x] No conflicting active design instructions remain.
- [x] Git whitespace validation passes.
- [x] PROJECT_STATUS.md accurately describes current state.

## Completion Report

Report:

1. Files created or modified.
2. Architectural decisions recorded.
3. Roadmap changes.
4. Obsolete design assumptions reconciled.
5. Existing source-code conflicts.
6. Remaining unresolved decisions.
7. Validation performed.
8. Recommended next development ticket.

Stop after documentation reconciliation.

Do not implement the physics migration.

## Reconciliation results

The documentation criteria above are satisfied subject to human review.
Updated AGENTS.md, architecture, game design, roadmap, project status and
the Combat, Energy, Physics, Procedural Generation and Floor Generation
specifications. ADR-002, Aiming and Traversal already define the target.

Moved 002–009, 011, 012 and 016 to completed/ and 001, 010, 010A, 013,
014 and this ticket to in-progress/. Updated 014D’s baseline and clarified
pending revisions in 015 and 017–020. Original 020 remains unvalidated.
Earlier next steps in historical reports are superseded by the roadmap.

Phase 1A integration precedes Babylon.js lighting. Phase 1A.6 gates 3D
migration on PHYS-001, followed by full regression in 1B and deterministic
floor grids in Phase 2. No dependencies or gameplay changes were made.

The [source review](../../ARCHITECTURE.md#planned-constrained-3d-migration)
identifies planar movement, hit queries, projection, fixed visual shot
height, navigation and room placement risks. Rapier compatibility, traversal
costs, airborne aim and room dimensions remain open for testing.

Automated checks covered ticket identity, placement, historical reports,
links, phase order and whitespace. Vitest passed 147 tests in 24 files.
TypeScript and Vite production build passed with the existing chunk size
warning. No browser or human gameplay validation was performed.

Review the roadmap against ADR-002, confirm the approval boundaries in
the handoff and approve this migration. Validate 013 and 014 before
starting BLACKSITE-015. No implementation ticket was started.

## Human validation

The user reviewed and approved the documentation migration and reconciliation.
