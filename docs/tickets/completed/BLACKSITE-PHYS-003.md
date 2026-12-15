# BLACKSITE-PHYS-003 — Player and enemy movement

## Status

Complete

## Scope and acceptance

After approved PHYS-002, resolve player and Crawler movement through
Rapier on the shared 60 Hz tick. Preserve walk and sprint speeds,
blocked Energy behavior, sliding, doorway crossings, safe lockdown,
enemy confinement, pause and restart. Keep hits and navigation planar.
Defer gravity, jumping and elevated surfaces.

## Completion report

Rapier now resolves player and Crawler motion on the existing fixed
tick. The game retains pose ownership, AI separation and Energy rules.
Enemy queries block all thresholds. Player queries follow wave locks.
Restart reuses geometry and scene disposal releases the world.

### Files

- Promoted pinned Rapier 0.21.0 to runtime in package.json and package-lock.json.
- Added src/physics/{ready,movement,movement.test}.ts and updated
  room-colliders.ts and src/physics-probe/probe.ts.
- Updated src/game-core/{encounter,player,pursuit}.ts, src/main.ts
  and the browser clock stub in src/main.test.ts.
- Updated README, architecture, physics, enemy AI, procedural generation,
  roadmap, project status and this ticket.

### Verification

Automated acceptance passed. All 168 tests across 27 files passed,
including sustained blocked sprint, sliding, shared stepping, pause,
lockdown, restart and 30 diagonal crossings per seam with opposing
enemy queries. Both npm builds passed strict TypeScript and Vite.
No lint script is configured. Headless Chromium opened production Entry,
sprinted into a wall and returned to Ready. The development probe
passed 8 facility and 33 replay checks.

Vite warns about large chunks. The main game chunk is about 1.90 MB
gzipped. The flat controller ignores vertical corrections. Query
capsules do not serve as persistent hit targets. Hits remain planar.

### Human validation

1. Run `npm run dev` and open the game. Check startup and walk and
   sprint along walls and into corners. Energy should stop draining
   when fully blocked.
2. Cross into Combat diagonally and try to retreat after lockdown.
   Check Crawler pursuit around obstacles and confinement at doors.
3. Clear waves and cross to Final. Check reopening, pause and restart
   after defeat or extraction. The next run should start with open doors.

After approval, proceed to PHYS-004 for projectile and melee hits.

Human review completed. PHYS-003 approved.
