# Energy and jetpack dash

[INPUT-002](../tickets/in-progress/BLACKSITE-INPUT-002.md) replaces the sprint
validated in [BLACKSITE-014](../tickets/completed/BLACKSITE-014.md).
The [shared clock](../decisions/ADR-001-shared-simulation-clock.md) runs at 60 Hz.

## Shift

Either Shift key triggers one dash. Release both before pressing again.
A short tap survives until the next tick. Holding, repeating or pressing
during a dash cannot queue another. At launch, lock the normalized movement
direction from WASD or the arrow keys. With no net input, use player facing.

The defaults in `src/game-core/energy.ts` move the player 3 units over 12
ticks (0.2 seconds). The first successful horizontal step spends 25 Energy
and counts one dash. A blocked start or insufficient Energy costs nothing.
Enemy units do not block a dash or get pushed by it.
Use normal collision sweeps and wall sliding. Stop early if fully blocked.
The player ignores damage on every successful dash step, including the
last. Enemy shots pass through and still hit cover. Shots already overlapping
when the dash ends can exit safely. A new crossing can hit normally.
Blocked starts grant no protection.
Hover and exhaust are visual only. Aim, weapon timing and gravity continue.

## Recovery and traversal

Start with 100 Energy. After 1.5 seconds without dashing or new spending,
restore 15 Energy per second up to the cap. Equipment can adjust the cap
and recovery rate. Pickups can restore Energy directly. The HUD shows
Energy and whether Shift is ready, active, held or awaiting recovery.

A grounded Space press spends 10 Energy for a jump or 15 for a valid
vault before evaluating Shift. Airborne dashes preserve vertical velocity.
Vault paths take priority over dash movement. Pause and run end cancel
dash input and motion and freeze recovery. Restart resets Energy.
