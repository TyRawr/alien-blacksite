# BLACKSITE-002: Isometric Camera

## Status

Complete

## Objective

Replace the initial prototype camera with a fixed-angle
orthographic camera suitable for an isometric shooter.

## Dependencies

- BLACKSITE-001

## Relevant Documentation

- docs/ARCHITECTURE.md
- docs/GAME_DESIGN.md

## Requirements

- Use an orthographic Babylon.js camera.
- Establish a consistent world coordinate convention:
  - X and Z represent the horizontal gameplay plane.
  - Y represents vertical elevation.
- Use an approximately 45-degree horizontal viewing angle.
- Use an approximately 45-degree downward viewing angle.
- Position the camera to observe the existing scene.
- Preserve orthographic proportions when resizing the browser.
- Keep camera configuration in the rendering layer.
- Expose a configurable camera target and viewing distance.
- Structure camera logic to support following a player later.
- Disable manual camera rotation and panning.
- Do not attach default camera controls that conflict with
  future gameplay input.

## Out of Scope

- Player movement
- Camera collision
- Dynamic zoom
- Camera shake
- Wall occlusion
- New gameplay systems

## Acceptance Criteria

- [x] Scene renders from an elevated diagonal perspective.
- [x] Parallel world edges remain parallel in projection.
- [x] Browser resizing does not distort the scene.
- [x] Camera does not rotate when dragging the mouse.
- [x] Camera configuration is isolated from game simulation.
- [x] Existing tests and build pass.

## Human Validation

The user approved the resize correction. These checks describe the original cube scene.

1. Run `npm run dev` and open the printed URL at 100% browser zoom.
2. Use responsive mode at 1200×600. Confirm the elevated diagonal view,
   parallel edges and four visible ground corners.
3. Keep height at 600 and reduce width through 900, 600 and 300.
   The cube should start shrinking below about 849 pixels wide.
   At 300 it should be half as wide as at 600. Check for clipping or stretching.
4. Return to 1200×600, then reduce height to 300. The cube should halve
   in size. Restore the original dimensions and check the framing returns.
5. Drag separately with the left and right mouse buttons. Confirm the
   camera neither rotates nor pans.

## Completion Report

### Implementation

The renderer uses a fixed orthographic ArcRotateCamera with configurable
target and distance and detached controls. The existing resize observer
now fits an 8×8 ground footprint using whichever viewport dimension
limits the scale. The previous fixed vertical span cropped the sides.
BLACKSITE-001 supplies the scene and engine resize handling. No new
dependencies, simulation changes or architectural conflicts.

### Automated validation

All six criteria are covered by automated checks and code review.
The new regression failed on the original projection at 600×600.
After the fix, `npm test` passed all four tests, including ground
visibility, proportional scaling, framing restoration and camera pose.
`npm run build` passed strict TypeScript and production bundling with
the existing chunk size warning. No lint script is configured.
Earlier headless drag checks predate this resize fix.

### Files changed for the resize correction

- `src/renderer/camera.ts`
- `src/renderer/camera.test.ts`
- `docs/ARCHITECTURE.md`
- `docs/PROJECT_STATUS.md`
- `docs/tickets/backlog/BLACKSITE-002.md`

### Human validation

The framing covers the centered prototype ground. Changing only the
spare dimension changes the surrounding space while scale stays constant.
The user approved proceeding to BLACKSITE-003.
