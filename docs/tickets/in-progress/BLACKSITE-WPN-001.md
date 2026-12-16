# BLACKSITE-WPN-001 — Pistol

## Status

Awaiting Human Validation

## Dependencies

[Phase 3 loadout and inventory](../../systems/INVENTORY.md) and [combat simulation](../../systems/COMBAT.md).

## Objective and requirements

Keep the common white starter pistol in slot 3. Preserve the empty primary slots and the knife in slot 4.

### Proposed presentation

- **Model and art** — Compact graphite body with a white inset and a single cyan light. Match the equipped model, ground pickup and inventory icon.
- **Firing sound** — A short, bright electronic snap with a quick decay.
- **Hit marker** — Flash a small white cross at the reticle for 6 ticks on confirmed damage.

### Current common-tier values

| Stat | Value |
| --- | --- |
| Damage | 20 per hit |
| Rate of fire | 225 shots/min (16 ticks apart) |
| Magazine capacity | 12 rounds |

Keep gameplay values in weapon data. Resolve firing and damage on the shared
60 Hz simulation step. Drive audio and visuals from confirmed game events.

## Acceptance criteria and validation

- [x] Review the proposed presentation and base values before implementation.
- [x] Test damage, cadence and magazine depletion at 30, 60 and 120 render FPS.
- [x] Verify fresh deployment and restart, a 1.2-second reload from finite reserves and quick melee without losing selection.
- [x] Check that a short click produces one sound and that the marker appears only on a damaging hit.
- [ ] Check model and icon readability at gameplay zoom and in inventory. Record automated results and human review.

## Implementation and validation

[Idle close-up](../../previews/pistol-idle.png) · [Running close-up](../../previews/pistol-running.png) · [Gameplay](../../previews/pistol-gameplay.png)

The Babylon.js pistol in renderer/pistol.ts attaches to the Meshy right
hand. Player and player-model adjust the forearm after sampling each pose.
Gear and item-art display the same design. Projectiles and encounter
report accepted shots and confirmed damage to main, pistol-audio and
hud.css. Existing common stats, ammo and collision are unchanged.

All 401 tests passed with four workers. Both builds passed with existing
chunk warnings. Projectiles tests cover 30/60/120 FPS, missed shots and
six ticks of feedback after switching. Renderer tests cover the shipped
rig, pose changes and pickup cleanup. Chromium on the fixed map recorded
one oscillator start and 12 to 11 rounds for one click, then a switch to
Blade. The close-ups isolate the character and use a closer camera.

The rig has no individual finger tracks. The prop follows the body's
travel direction while running. Gameplay aim still follows the pointer.
The loading capsule has no hand. Human checks remain open.

1. Deploy and inspect the white starter pistol in Tab and at gameplay zoom.
   Run, turn and switch between 3 and 4. Try F and return to the pistol.
2. Listen for one short snap per shot. Check for a white cursor cross
   on enemy damage and no cross on misses or hits against cover.
3. Drop the pistol, check its pickup colors, recover it and restart.

## Revision — extended right arm

Renderer pistol.ts now poses both arm segments after the animation clips
with a 10° elbow bend. The wrist stays level relative to the body. Gameplay
aim and movement are unchanged. Updated the linked Chromium previews and
player-model.test.ts to check extension during idle and running and release
when switching away. All 401 tests and the production build passed with the
existing chunk warning. Review the shoulder silhouette during turns and
switch between slots 3 and 4 to check the transition.

## Revision — mouse-facing movement

[Strafe](../../previews/pistol-strafe.png) · [Backward jog](../../previews/pistol-backpedal.png)

Player and player-model now keep the mesh facing the mouse, superseding
the travel-facing behavior above. The supplied rig lacks dedicated lateral
and reverse jogging clips. The renderer adjusts the thigh, knee and ankle
rotations over the running cycle, blending diagonal steps according to
actual displacement relative to aim. Movement, collision and shooting are
unchanged. Updated README and player-model tests.

Reviewed poses in Chromium. All 402 tests and the production build passed
with the existing chunk warning. Hold aim on one point while circling,
retreating and sprinting. Turn the mouse while moving and check for foot
sliding, particularly on diagonals and during abrupt reversals.

## Revision — pistol cadence and projectile presentation

Game-core projectiles reduces the pistol from 300 to 225 shots/min and
moves its initial point from 0.80 to 1.06 units forward. The original
spawn segment check still covers the entire path. Renderer pistol and
projectiles align the smaller streak with the animated model before
blending it onto the simulation path. Rifle and enemy visuals are unchanged.

All 404 tests and the production build passed with the existing chunk
warning. Projectiles and player-model tests cover 16-tick intervals at
30/60/120 FPS, nearby cover, streak dimensions, hand alignment and
independence from later turns. Check single and sustained fire while
stationary and strafing, including near walls. Human review pending.

## Revision — cursor aiming

src/main.ts projects ranged aim at launch height from the simulated
player on firing ticks. Updated AIMING.md and COMBAT.md. The moving
pistol landing test in src/main.test.ts checks that the forward path
crosses the cursor at launch height. All 404 tests and the production
build passed with the existing chunk warning.

Check stationary and strafing shots in several directions, then jump
and fire near cover. Shots remain horizontal. The animated muzzle can
offset the first part of the visible streak. Human review pending.

## Revision — finite pistol ammunition

Projectiles and encounter now preserve a separate 36-round pistol reserve
across switches and floors. The HUD displays the count. Existing ammo
pickups still replenish only the primary pool. Updated COMBAT and INVENTORY.
Projectile, loadout, HUD and main tests cover depletion, switching and carry.
All 410 tests and the production build passed with the existing chunk warning.

Check 12 / 36 at deployment, reload and switch weapons, then exhaust all
48 rounds and verify Out of ammo. Restart should restore 12 / 36.
