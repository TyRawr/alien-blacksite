# WPN-010 — Knockback interrupts attack windup
Status: Awaiting Human Validation

Restart the attack timer only when knockback moves a winding-up enemy.

Shared knockBack in enemies.ts checks displacement after collision resolution.
Applied in melee.ts and projectiles.ts. Updated melee and grenade launcher
tests and COMBAT.md. All 89 focused tests and TypeScript passed.
Knock back a Crawler or Spitter just before impact and check the warning
starts over. Repeat during recovery and against a wall to verify timing.
