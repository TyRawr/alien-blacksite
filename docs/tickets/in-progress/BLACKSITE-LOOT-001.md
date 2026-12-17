# BLACKSITE-LOOT-001 — Need-based enemy resource drops
Status: Awaiting Human Validation

Revise BLACKSITE-019 enemy resource selection to favor missing supplies,
exclude full pools and supply usable ammo for equipped guns.

Updated game-core/loot.ts and encounter.ts to weight the existing 40%
resource roll by missing fractions at death. Ammo targets the most depleted
equipped reserve. Room loot and gear are unchanged. See systems/COMBAT.md.
Updated loot.test.ts and hud.test.ts. The old HUD fixture damaged the player
after the roll and now sets up missing health before death.
All 423 tests, production build and diff checks passed. Build warns on chunk size.

Playtest by reloading the starter pistol while health and Energy are full.
Only ammo should drop on successful resource rolls. Then take damage and
compare mixed drops. Verify ammo supply feels adequate over multiple rooms.
