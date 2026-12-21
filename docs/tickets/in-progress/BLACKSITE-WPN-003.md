# BLACKSITE-WPN-003 — Grenade launcher

## Status

Awaiting Human Validation

## Dependencies

[Phase 3 loadout and inventory](../../systems/INVENTORY.md) and [combat simulation](../../systems/COMBAT.md).
[Shared explosion physics](BLACKSITE-WPN-006.md) handles the impact burst.

## Objective and requirements

Add a primary weapon with a visible energy orb that bursts on first impact. Use the existing primary reserve for the prototype. Make it available in preparation for playtesting without changing the default kit.

### Proposed presentation

- **Model and art** — Broad rounded housing with a luminous amber ring. Echo the ring on the pickup, inventory icon, orb and expanding impact effect.
- **Firing sound** — A low synthetic pulse on firing followed by a separate impact chime when the orb bursts.
- **Hit marker** — Expand one white ring around the reticle for 10 ticks if the burst damages any enemy. Show one ring even when several enemies take damage.

### Proposed common-tier values for playtesting

| Stat | Value |
| --- | --- |
| Damage | 80 once per eligible enemy within 2.5 world units of impact, with no extra direct-hit damage |
| Rate of fire | 60 shots/min (60 ticks apart) |
| Magazine capacity | 4 rounds |

Keep gameplay values in weapon data. Resolve firing and damage on the shared
60 Hz simulation step. Drive audio and visuals from confirmed game events.

## Acceptance criteria and validation

- [ ] Review the proposed presentation and base values before implementation.
- [ ] Test damage, cadence and magazine depletion at 30, 60 and 120 render FPS.
- [ ] Test center and boundary hits, targets outside the radius, solid cover, simultaneous targets and a miss. An orb must resolve at most once.
- [ ] Check that an empty burst has an impact effect but no hit marker. Verify reload, switching and floor carry.
- [ ] Check model and icon readability at gameplay zoom and in inventory. Record automated results and human review.

## Implementation and validation

The current request supersedes the proposed orb and flat damage. The large
amber-banded cylinder travels at 12 units/s and delivers 80–40 base damage.
UI-002 damage numbers retain the steady cursor. The default robot and dropped
pickup share the launcher model. One launcher starts in the stash. Market
price is 120 credits. Default equipment and random loot tables are unchanged.

Updated game-core projectiles, encounter, items and market, renderer launcher,
gear, robot equipment, projectiles and explosions, main, audio, inventory art,
stat display, preparation and HUD. See COMBAT.md. TypeScript, diff checks and
226 tests across 31 paths passed, including cadence at 30/60/120 FPS,
magazine, switching, floor carry, model alignment, UI, effects and audio.

Equip from stash, switch with 1 or 2 and try firing at the floor near a group.
Check shot visibility, audio balance, blast readability, reload and knockback.
Browser appearance and sound await human review. The projectile uses existing
swept centerline collision. The legacy comparison model is unchanged.

## Cursor arc revision

Aimed rounds now use grenade-arc.ts and game-core/projectiles.ts for a
per-shot parabola to the selected surface. The earlier 12 units/s value
caps horizontal speed. Renderer robot, robot-equipment and projectiles
align the barrel and grenade with the trajectory. See COMBAT.md.

TypeScript and 69 targeted tests passed, including a screen-to-impact shot
over a cabinet, 30/60/120 FPS, short elevated shots and wall interception.
Check close and distant shots in Entry and fire over benches at groups.
The first solid or enemy along the arc can intercept the grenade. Without
a cursor target the existing direction-only fallback stays straight.

## Compact drum revision

Updated renderer/launcher.ts, robot-equipment.ts, robot.test.ts and
item-art.ts. The held and dropped models share the slimmer stock, fluted
six-chamber drum and short barrel. The shared SVG follows that silhouette.
The muzzle tracks the barrel exit. Capacity remains four rounds.

51 focused tests, TypeScript, SVG parsing and whitespace checks passed.
Check the model in hand and on the floor, the small stash icon and the
launch point in play. Visual review is pending.
