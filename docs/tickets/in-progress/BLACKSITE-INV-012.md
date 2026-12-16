# BLACKSITE-INV-012 — Extraction rewards and death penalties

## Status

Awaiting Human Validation

## Dependencies

BLACKSITE-INV-011

## Objective and requirements

Carry inventory across floors, bank eligible gains once on extraction and discard unsecured gains on death. Preserve secured property.

Follow the [Phase 3 design](../../systems/INVENTORY.md). Permanent storage and online services are out of scope.

## Acceptance criteria and validation

- [ ] Test previously owned gear replaced during play, repeated outcome events and restart. Review both outcome screens.
- [ ] Relevant automated regressions pass and human review is recorded.

## Implementation and validation

Added outcome.ts and updated encounter, backpack, inventory, gear loot,
market and preparation to bank new loot once, protect the prepared kit and
separate secured stack units. Main, resource display, HUD styles and the
preparation panel show the outcome and let players claim overflow.

All 390 automated tests passed with four workers. Both builds passed with
existing chunk warnings. Outcome, expedition and client tests cover retries,
repeated extraction and death, replaced gear, attachments, partial stacks,
full stash, restart and both report messages. Human review pending.

1. Equip a find, leave a previously owned item on the ground and take the
   lift. Check that gear and pending rewards carry without a payout.
2. Extract. Compare the report to secured funds and the stash. The extraction
   bonus is included once. The original kit returns. Verify a market purchase.
3. Redeploy, equip new loot and die. Check forfeited gains on the report,
   then verify the original kit, stash and previously banked balances.
4. Restart and check that pending balances are zero. Keep the page open
   throughout because the session is in memory.
