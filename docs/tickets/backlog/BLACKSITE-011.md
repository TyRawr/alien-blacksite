# BLACKSITE-011: Player Death and Encounter Restart

## Status

Approved

## Objective

Implement a formal player death state, game-over interface,
and encounter restart functionality without requiring a
browser refresh.

## Dependencies

- BLACKSITE-010
- BLACKSITE-010A

## Relevant Documentation

- AGENTS.md
- docs/ARCHITECTURE.md
- docs/systems/COMBAT.md
- docs/systems/ENEMY_AI.md

## Requirements

- Reuse the existing player health implementation.
- Introduce explicit game lifecycle states.
- Support at minimum:
  - Playing
  - Defeated
- Transition to Defeated when player health reaches zero.
- Emit the player death event exactly once.
- Prevent player movement, aiming commands, and firing
  after death.
- Stop active combat simulation after death.
- Keep rendering and interface interaction functional.
- Display a simple game-over overlay.
- Include a Restart button.
- Restart must not reload the browser page.
- Reset player position, health, aim, and input state.
- Restore initial enemy spawn positions and health.
- Clear enemy aggression and pending attacks.
- Remove all active projectiles and temporary effects.
- Reset simulation timers and weapon cooldowns.
- Reset the camera to the player spawn location.
- Ensure repeated restarts do not create duplicate
  event listeners or simulation loops.
- Provide a reusable encounter reset mechanism.

## Implementation Guidance

Inspect the current game lifecycle before adding state.

Keep gameplay reset logic independent of the renderer.

Do not duplicate scene initialization unnecessarily.

The restart mechanism will later be reused for complete
expedition resets.

## Automated Tests

- Zero health transitions the game to Defeated.
- Death is processed exactly once.
- Defeated players cannot move or fire.
- Restart restores initial player state.
- Restart restores initial enemy state.
- Restart removes active projectiles.
- Restart clears aggression and attack timers.
- Repeated resets produce equivalent initial state.

## Out of Scope

- Persistent progression
- Roguelite death penalties
- Extraction
- Victory conditions
- Ammunition management
- Production death animations

## Acceptance Criteria

Checks reflect automated validation and code review. The user approved this ticket.

- [x] Player death stops combat.
- [x] Game-over overlay appears.
- [x] Restart button functions without page reload.
- [x] Player and enemies return to initial state.
- [x] Projectiles and attack timers are cleared.
- [x] Repeated restarts remain stable.
- [x] Existing tests and build pass.
- [x] Relevant documentation is updated.

## Human Validation

Validation checklist. Perform at least five complete defeat and restart cycles.

1. Run `npm run dev`, open the printed URL and note the initial camera,
   upward aim, three enemy spawns and 100/100 HP.
2. Move toward the center. Damage one Crawler, defeat another and let
   the survivors attack. Fire away from them as HP reaches zero.
3. Confirm Game over appears once. Try WASD, aiming and firing. Check
   that player, enemies and shots stay frozen. Resize the window and
   confirm the dialog stays usable.
4. Hold a movement key and click Restart. Confirm there is no page
   reload, unintended movement or shot. Release the key. Verify full HP,
   original spawn, camera and aim, three idle healthy enemies and no
   leftover projectiles, flashes or pending attacks.
5. Test fresh movement, aim, firing, damage response and enemy attacks.
   Repeat through five restarts, checking for duplicate shots, faster
   movement, duplicate enemies or multiple dialogs.

## Completion Report

BLACKSITE-010 and 010A supply health, attacks and aggression. Their
human reviews remain pending. No architectural conflicts were found.

### Implementation and files

- Added `src/game-core/encounter.ts` and `src/game-core/encounter.test.ts`
  for Playing, Defeated, one-time death notification and reusable reset.
- Updated `src/game-core/player.ts` to stop fixed steps on lethal damage.
- Updated `src/main.ts`, `index.html`, `src/input.ts`, `src/input.test.ts`
  and `src/renderer/player.ts`. Added `src/main.test.ts`.
- Updated architecture, combat, enemy AI, roadmap, project status and this ticket.

The reset uses existing factories for mutable state. Static room data,
navigation, scene, render loop and input bindings persist across attempts.
No new dependencies were introduced.

### Automated validation

All 72 tests in 16 files passed. Tests cover a lethal catch-up frame,
single death callback, frozen combat, restored timers and entities,
and five consecutive button-handler resets. The integration test uses
NullEngine, simulated DOM events and stubbed dialog methods. It checks
scene and listener counts, camera, input, HP and mesh counts.
Strict TypeScript and Vite production build passed with the existing
bundle size warning. No lint script is configured.

### Limitations and next ticket

Reset restarts the current room without persistence or penalties.
The user approved proceeding to BLACKSITE-012.
