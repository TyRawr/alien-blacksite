# Energy and sprinting

Implemented in `src/game-core/energy.ts`. Human validation passed under
[BLACKSITE-014](../tickets/completed/BLACKSITE-014.md). See the
[shared clock decision](../decisions/ADR-001-shared-simulation-clock.md).

## Balance

The typed `sprintConfig` holds these defaults. Movement, the HUD,
pickups and tests read the same maximum. Do not hard-code the derived rates.

| Setting | Default |
| --- | ---: |
| Maximum and starting Energy | 100 |
| Sprint speed multiplier | 1.6× |
| Drain per active sprint second | 20 |
| Regeneration per active second after delay | 15 |
| Regeneration delay after sprint ends | 1.5 s |
| Minimum Energy to start | 10 |

At the current walk speed of 5 units/s, sprint covers 8 units/s on open
ground. Full Energy supports five continuous seconds without pickups.

## Rules for each active tick

1. Combine both Shift keys into one held action. A living player can
   start sprinting while moving with Shift held and at least 10 Energy.
   Starting movement after pressing Shift also works. The threshold only
   gates entry. An active sprint can continue below 10 until empty.
2. Apply the multiplier once to normalized player movement before the
   existing swept collision and sliding checks. Only ticks with actual
   movement count for sprint drain and duration. Opposing inputs, idle
   Shift and pushing directly into a wall cost nothing. Sliding counts.
3. Drain at the configured rate using the shared fixed step. Stop on
   release, stopping movement or depletion. Clamp to [0, maximum].
   At zero, require release of both Shift keys and a fresh press. Key
   repeat, a pickup or recovery while held cannot bypass this lock.
4. Start the delay when sprint ends. Idle Shift does not keep restarting
   it. After 1.5 active seconds without sprinting, restore 15/s up to the
   cap, including while walking or waiting for release. Never drain and
   regenerate in the same tick. A new sprint interrupts recovery.
5. Preserve Energy, remaining delay and input state through room changes.
   Energy pickups grant up to 25 immediately, preserve the delay and
   release requirement, and remain on the floor at full capacity.

Only Playing advances these rules. Pause, focus loss, hidden tabs,
defeat and victory clear sprint and held input and freeze Energy and
timers. Resume requires fresh input and ignores suspended wall time.
Restart restores full Energy, normal movement, no held keys, no lock
and no pending delay. Never retain a speed multiplier on the player.

Sprint affects only player movement. Aiming, firing, reloads, projectile
travel and lifetime, AI, attacks, wave delays and environmental timers
keep their ordinary rates. Count sprint duration from active sprint ticks.
Optional distance uses actual displacement after collision.

## Feedback and verification

Display current and maximum Energy, a bar and a text status beside Shift.
Distinguish ready, sprinting, insufficient Energy and release required.
A release prompt takes precedence during depletion lockout.

Test 10 versus just under 10, blocked and diagonal movement, short taps,
both Shift keys, depletion, recovery, focus changes, crossings, pickups
and restart. Compare equal active tick counts at different render rates.
Browser checks belong to tickets 014, 015 and 017–020.

## Jumping and vaulting

A grounded Space press spends 10 Energy for a jump or 15 for a valid
vault before sprint evaluation and
starts the usual regeneration delay. Insufficient Energy or an airborne
press costs nothing. Vertical motion alone and controlled vault movement never count as sprinting.
