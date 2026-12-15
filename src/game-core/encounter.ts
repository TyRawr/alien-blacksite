import { sprintConfig } from "./energy";
import { createMelee } from "./melee";
import { createMovement } from "../physics/movement";
import { createEnemyShots } from "./enemy-shots";
import { createLoot } from "./loot";
import { stepAttacks } from "./attacks";
import { roomSolids } from "./collision";
import { roomAt } from "./facility";
import { crawler, createEnemies, type Enemy } from "./enemies";
import { createNavigation, distance } from "./navigation";
import { createPlayer, createSimulation, damagePlayer, type Movement } from "./player";
import { createProjectiles } from "./projectiles";
import { pursue } from "./pursuit";
import { createWaves } from "./waves";
import type { Room } from "./room";

export interface FloorCarry {
  health: number;
  energy: number;
  regenDelay: number;
  magazine: number;
  reserve: number;
  stats: {
    elapsed: number; sprintDuration: number; enemiesDefeated: number; damageTaken: number;
    roomsCleared: number; shotsFired: number; hits: number; pickups: number;
  };
}

export function createEncounter(room: Room, onPlayerDeath: () => void, others: readonly Room[] = [],
  onRoomCleared: (room: Room) => void = () => {},
  random: () => number = Math.random,
  carry?: FloorCarry,
) {
  const rooms = [room, ...others];
  // Fixed layouts require every encounter. Generated branches can opt out.
  const destination = rooms.find(r => r.extraction || r.transition);
  const mandatory = rooms.filter(r => r.encounter && r.mandatoryEncounter !== false);
  const motion = createMovement(rooms);
  const layout = rooms.flatMap(roomSolids);
  // Only enemy navigation treats open thresholds as solid.
  const navigation = new Map(rooms.map(r => {
    const bounds = roomSolids({ ...r, sockets: r.sockets.map(s => ({ ...s, open: false })) });
    return [r, createNavigation(r, bounds, crawler.radius)];
  }));

  function initialState() {
    const stats = { elapsed: 0, sprintDuration: 0, enemiesDefeated: 0, damageTaken: 0, roomsCleared: 0 };
    const solids = [...layout];
    const player = createPlayer(room.playerSpawn);
    const loot = createLoot(random);
    const visited = new Map<string, Set<Enemy>>();
    const enemies = createEnemies([], crawler, enemy => {
      for (const owner of rooms) {
        if (visited.get(owner.instanceId)?.delete(enemy)) {
          stats.enemiesDefeated++;
          loot.drop(enemy.position, owner, navigation.get(owner)!);
          break;
        }
      }
    });
    const waves = new Map<Room, ReturnType<typeof createWaves>>();
    function visit(r: Room) {
      if (visited.has(r.instanceId)) return;
      const group = r.encounter ? new Set<Enemy>() : enemies.spawnGroup(r.enemySpawns);
      visited.set(r.instanceId, group);
      if (r.initialLoot) {
        for (const position of r.lootSpawns ?? []) {
          loot.active.add({ position: { ...position }, definition: { ...r.initialLoot } });
        }
      }
      if (r.encounter) {
        waves.set(r, createWaves(r, r.encounter, navigation.get(r)!, enemies, group, solids, cleared => {
          stats.roomsCleared++;
          onRoomCleared(cleared);
        }));
      }
    }
    visit(room);
    const shots = createProjectiles(undefined, undefined, motion.castCover, enemies);
    const enemyShots = createEnemyShots(motion.castCover);
    const simulation = createSimulation(player, motion);
    if (carry) {
      player.health = carry.health;
      shots.ammo.magazine = carry.magazine;
      shots.ammo.reserve = carry.reserve;
      simulation.sprint.energy.current = carry.energy;
      simulation.sprint.energy.delay = carry.regenDelay;
    }
    const melee = createMelee(enemies, motion.castCover, motion.moveEnemy);
    return { melee, current: room, stats, loot, solids, waves, visit, visited, player, enemies, shots, enemyShots, simulation, sprint: simulation.sprint };
  }

  let world = initialState();
  let state: "Playing" | "Paused" | "Defeated" | "Victorious" = "Playing";

  function stats() {
    const totals = { ...world.stats, ...world.shots.stats, pickups: world.loot.collected };
    if (carry) {
      for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += carry.stats[key];
    }
    return totals;
  }

  function padStatus(pad: Room["extraction"]) {
    if (!pad) return undefined;
    const unlocked = mandatory.every(r => world.waves.get(r)?.status.phase === "Cleared");
    const inRange = destination === world.current && distance(world.player.position, pad) <= pad.radius;
    return { unlocked, inRange };
  }

  function advance(
    seconds: number, movement: Movement, consumeFire: () => boolean,
    consumeReload?: () => boolean, consumeJump?: () => boolean, consumeMelee?: () => boolean,
  ) {
    if (state !== "Playing") return 1;
    const { player, enemies, shots, enemyShots, simulation, sprint } = world;
    const alpha = simulation.advance(seconds, movement, (dt, sprinted) => {
      world.stats.elapsed += dt;
      if (sprinted) world.stats.sprintDuration += dt;
      const next = roomAt(rooms, player.position, world.current);
      if (next !== world.current) {
        for (const enemy of world.visited.get(world.current.instanceId)!) {
          Object.assign(enemy.previous, enemy.position);
          if (enemy.state === "AttackWindup") {
            enemy.state = "AttackRecovery";
            enemy.attackRemaining = enemy.definition.recoverySeconds;
          }
        }
        world.waves.get(world.current)?.leave();
        world.current = next;
        world.visit(next);
      }
      const local = world.visited.get(next.instanceId)!;
      const waves = world.waves.get(next);
      waves?.step(player, simulation.previous, dt);
      if (waves) motion.setLocked(next, !!waves.barriers);
      pursue(local, player.position, dt, navigation.get(next)!, motion.moveEnemy);
      const busy = world.melee.beginTick(consumeMelee?.() ?? false);
      const hits = shots.stats.hits;
      shots.step(player, consumeFire() && !busy, dt, consumeReload?.());
      world.melee.resolve(player, shots.stats.hits !== hits);
      waves?.afterDamage();
      if (waves) motion.setLocked(next, !!waves.barriers);
      const before = player.health;
      enemyShots.step(player, simulation.previous, dt);
      stepAttacks(local, player, motion.castCover, dt, hit => damagePlayer(player, hit.damage), enemyShots.launch);
      world.stats.damageTaken += before - player.health;
      world.loot.step(dt, player, shots, sprint.energy, world.solids);
    }, consumeJump);
    if (player.health === 0) {
      sprint.setHeld(false);
      shots.cancelReload();
      state = "Defeated";
      onPlayerDeath();
    }
    return alpha;
  }

  return {
    get state() { return state; },
    get stats() { return stats(); },
    get extraction() { return padStatus(destination?.extraction); },
    get transition() { return padStatus(destination?.transition); },
    transitionState(): FloorCarry | undefined {
      const pad = padStatus(destination?.transition);
      if (state !== "Playing" || world.player.health <= 0 || !pad?.unlocked || !pad.inRange) return;
      const { energy } = world.sprint;
      const { magazine, reserve } = world.shots.ammo;
      return {
        health: world.player.health, energy: energy.current, magazine, reserve,
        regenDelay: energy.active ? sprintConfig.regenDelay : energy.delay, stats: stats(),
      };
    },
    extract() {
      if (state !== "Playing" || world.player.health <= 0) return false;
      const pad = padStatus(destination?.extraction);
      if (!pad?.unlocked || !pad.inRange) return false;
      state = "Victorious";
      world.sprint.setHeld(false);
      return true;
    },
    get energy() { return world.sprint.energy; },
    setSprint(held: boolean) {
      if (state === "Playing") world.sprint.setHeld(held);
    },
    setPaused(paused: boolean) {
      if (state !== "Playing" && state !== "Paused") return;
      if (paused) world.sprint.setHeld(false);
      state = paused ? "Paused" : "Playing";
    },
    get pickups() { return world.loot.active; },
    get pickupFeedback() { return world.loot.feedback; },
    get waveStatus() { return world.waves.get(world.current)?.status; },
    get barriers() { return world.waves.get(world.current)?.barriers; },
    get currentRoom() { return world.current; },
    get visitedRooms(): ReadonlyMap<string, ReadonlySet<Enemy>> { return world.visited; },
    get player() { return world.player; },
    get previous() { return world.simulation.previous; },
    get enemies() { return world.enemies.active; },
    get meleeArc() { return state === "Playing" ? world.melee.arc : undefined; },
    get windingUp() { return state === "Playing" && world.melee.windingUp; },
    get weapon() { return world.shots.weapon; },
    get ammo() { return world.shots.ammo; },
    get enemyShots() { return world.enemyShots.active; },
    get shots() { return world.shots.active; },
    advance,
    dispose: motion.dispose,
    reset() {
      for (const r of rooms) motion.setLocked(r, false);
      world = initialState();
      state = "Playing";
    },
  };
}
