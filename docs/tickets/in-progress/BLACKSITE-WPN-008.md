# WPN-008 — Shotgun

Status: Awaiting Human Validation

Five-shell shotgun with cone fire, falloff beyond three world units, inventory art, switching instructions, held model and shot sound. Use existing primary slots and reserves.

Implemented in game-core projectiles, encounter, items, market, loadout and
equipment-stats. See COMBAT.md for provisional balance. Uses the existing
shared primary reserve. One common shotgun in the preparation stash, also
available for 96 credits. Random loot tables and default equipped kit unchanged.

Updated main, inventory art, preparation, stat display, HUD, control hints,
robot equipment and aiming, pellet visuals and combat audio. The default
robot has the model. The legacy comparison player remains unchanged.

TypeScript, diff checks and 161 tests across 22 affected paths passed.
Includes spread, cover, falloff, magazine, switching, equipment, model grip,
HUD and audio buffer checks. Visual, listening and balance review pending.

Equip from Stash into Primary I or II, deploy and switch with 1–4, wheel
and Q. Fire at grouped and distant enemies, test cover, reload after five
shots and check the blast, pump, icon and hand placement.

Balance revision supersedes the original magazine and damage values.
projectiles.ts now uses four shells, a 45° spread and 87.5 damage (+25%).
Falloff rounds to half points. Updated COMBAT.md and shotgun, HUD and
preparation tests. TypeScript and 52 focused tests passed. Check spread
against groups and reload after four shots.
