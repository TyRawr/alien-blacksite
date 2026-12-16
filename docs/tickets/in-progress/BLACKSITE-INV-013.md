# BLACKSITE-INV-013 — Loot distribution and economy balancing

## Status

Awaiting Human Validation

## Dependencies

BLACKSITE-INV-012

## Objective and requirements

Tune drop distributions, prices and rewards against representative seeded expeditions.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [x] Report reward and cost samples. Compare direct and optional routes and review upgrade pacing.
- [ ] Relevant automated regressions pass and human review is recorded.

## First-raid playtest — 2026-12-16

The player found combat too easy and reported getting the best weapons too
quickly. This was one successful extraction. Seed, route and weapons used
were not recorded.

| Measure | Reported result |
| --- | --- |
| Active time | 95.3 s |
| Rooms cleared | 3 |
| Enemies defeated | 34 |
| Shots fired | 197 |
| Projectile hits | 124 (62.9% of shots) |
| Damage taken | 10 |
| Sprint time | 11.7 s |
| Pickups collected | 6 |
| Extraction bonus | 50 credits and 1 upgrade core |
| Run total including extraction | 125 credits, 3 scrap and 5 upgrade cores |

### Questions for the balance pass

- How often can players clear a raid this quickly while taking so little
  damage? Compare time and damage taken across seeds and routes.
- The starter backpack already contains an epic rifle and a legendary
  pistol. Compare the same seeds with common starter gear. Record when
  players first obtain and use top-tier weapons from each source.
- Track credits, scrap and cores separately against upgrade costs. Check
  which resource limits early progression once extraction banking is live.

## Balance pass

All starter equipment is common with the same layout. Enemy gear rolls
fall from 20% to 10%. Crates, guaranteed branch items, rarity odds and
combat settings are unchanged. Optional rooms pay 6 scrap instead of 5.

### Seeded samples

Run `npm test -- src/economy.test.ts --reporter=verbose --silent=false`.
Each pair shows direct / all branches for two floors, visiting each branch
after its junction. Assume reachable kills, both crates, every item collected
and extraction. These are gross offers before capacity, sales or salvage.
Enemy drops include field kits. Credits are identical across each pair.

| Seed | Branches | Kills | Enemy drops | Credits | Scrap | Cores |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 50 / 50 | 5 / 5 | 175 | 6 / 6 | 7 / 7 |
| 1 | 3 | 42 / 51 | 3 / 5 | 150 | 6 / 24 | 6 / 8 |
| 3 | 1 | 42 / 45 | 8 / 7 | 150 | 6 / 12 | 7 / 7 |
| 11 | 3 | 42 / 51 | 4 / 6 | 150 | 6 / 24 | 6 / 6 |
| 42 | 2 | 34 / 40 | 2 / 2 | 125 | 6 / 18 | 6 / 6 |
| 12345 | 2 | 34 / 40 | 1 / 2 | 125 | 6 / 18 | 4 / 5 |
| 2147483648 | 3 | 42 / 51 | 4 / 6 | 150 | 6 / 24 | 6 / 7 |
| 4294967295 | 1 | 50 / 53 | 3 / 7 | 175 | 6 / 12 | 8 / 9 |

Across the same seeds, enemy drops went from 54 to 30 direct and 64 to 40
with branches. The old kit guaranteed two top-tier weapons before deployment.
Both versions offered an epic pistol in the first crate on 4294967295.
The tuned full route also offered one from a floor 2 enemy on 2147483648.
No other epic or legendary weapons appeared. This small sample does not
establish a lower frequency of high-tier field finds. Market stock is common.

A rifle now costs 96 credits (was 48), a vest 72 (was 36) and an optic
24 (was 12). Every sample covers a rifle and optic. Only the longest
direct routes cover a rifle and vest without sales. The first two upgrades
still cost 2 then 4 scrap. The final step rises from 6 scrap and 1 core
to 12 scrap and 4 cores. Scrap limits direct runs to two levels from
crates alone. Two branches fund the remaining step in one raid.
Dismantling spares can accelerate this. Even all nine common spare equipment
items yield only 18 scrap and no cores, so they cannot fund level 3 alone.

### Validation

Updated backpack, gear-loot, encounter, resources, market and INVENTORY.md.
Added economy.test.ts and adjusted backpack, resources, market, outcome
and expedition regressions. All 393 tests passed with four workers.
Both builds passed with existing chunk warnings. INV-012 review remains open.

1. Start fresh with `?seed=42` and `?seed=11`. Run each direct and with
   branches, opening both crates. Repeat each route to check variability.
2. Record active time, damage, first top-tier pickup source and floor,
   and first use. Compare to the initial 95.3 s and 10 damage observation.
   The old run has no recorded seed. The automated comparison covers
   offers only and cannot establish combat difficulty or actual usage.
3. Check banked totals against items actually collected. Try buying a
   rifle and optic, then upgrading a spare before dismantling anything.
   Review whether detours and the final upgrade feel worthwhile.

## Revision — pistol and knife start

The requested default replaces the populated kit above. Backpack and
loadout now start with a common pistol selected in slot 3 and the existing
blade in slot 4. Both primary slots and the backpack are empty. The spare
Cargo Pack stays at base. There are no spare starter items to dismantle.
Seeded gross offers are unchanged. Actual collections and clear times need
another playtest with the pistol.

Rifle-dependent tests now supply their own kit. Economy, loadout and
client checks cover the new selection, ammo, floor transfer and restart.
All 394 tests and both builds passed with existing chunk warnings.

For human review, start a fresh session, check the empty backpack,
fire immediately and press F for a quick strike. Confirm that restart
restores the prepared kit. Use this start for the route checks above.

## Revision — rarer equipment and white starter pistol

The rarity table now gives 92.46% common, 5% uncommon, 2% rare, 0.5%
epic and 0.04% legendary per equipment roll for Crawlers, crates and
optional rooms. The existing 10% Crawler drop roll includes one field kit
entry among ten equal choices. On reachable ground the legendary chance
is 0.036% per successful drop including kits, or 0.0036% per kill.
The common starter pistol bypasses rolls. Preparation now colors equipped
icons by rarity independently of the selected slot highlight.

Repeating the eight seed pairs above produced 32 direct and 42 full-route
enemy drops. Fewer bonus rolls change subsequent draws in the gear stream.
Neither route offered an epic or legendary weapon in this sample. Cores
for both routes were 6, 5, 5, 5, 4, 4, 5 and 7 in table order. Credits
and scrap were unchanged. Verify the white pistol at preparation, in Tab
and after restart. Compare found gear colors to their rarity labels.

All 396 tests passed with four workers, including tier boundaries, 10,000
evenly spaced rolls, preparation and restart. Both builds passed with
existing chunk warnings. Human review pending.
