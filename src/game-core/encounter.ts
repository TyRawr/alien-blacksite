import { projectileHit } from "../physics/hits";
import { createRun } from "./outcome";
import { createMarket, type Market } from "./market";
import { createResources, type ResourceState } from "./resources";
import { effectiveStats } from "./equipment-stats";
import { createLoadout, type Selection, initialLoadout } from "./loadout";
import { createMelee } from "./melee";
import { createMovement } from "../physics/movement";
import { createEnemyShots } from "./enemy-shots";
import type { Location } from "./backpack";
import { createGearLoot, gearRandom } from "./gear-loot";
import { createFloorRandom, generationVersions } from "./generation";
import { createLoot } from "./loot";
import { stepAttacks } from "./attacks";
import { roomSolids } from "./collision";
import { roomAt } from "./facility";
import { crawler, createEnemies, type DamageEvent, type Enemy } from "./enemies";
import { createNavigation, distance } from "./navigation";
import { createPlayer, createSimulation, damagePlayer, type Movement } from "./player";
import { createProjectiles } from "./projectiles";
import { pursue } from "./pursuit";
import { createWaves } from "./waves";
import type { ActorPosition, Block, Point, Room } from "./room";

export interface FloorCarry {
  run: ReturnType<typeof createRun>;
  resources: ResourceState;
  nextFloor: number;
  health: number;
  energy: number;
  regenDelay: number;
  loadout: ReturnType<typeof initialLoadout>;
  reserve: number;
  pistolReserve: number;
  stats: {
    elapsed: number; dashes: number; enemiesDefeated: number; damageTaken: number;
    roomsCleared: number; shotsFired: number; hits: number; pickups: number;
  };
}

export function createEncounter(room: Room, onPlayerDeath: () => void, others: readonly Room[] = [],
  onRoomCleared: (room: Room) => void = () => {},
  random: () => number = Math.random,
  carry?: FloorCarry,
  floor?: { seed?: number; floorIndex?: number },
  market?: Market,
) {
  const session = carry?.run.session ?? market ?? createMarket();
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

  const floorNumber = floor?.floorIndex ?? carry?.nextFloor ?? 0;
  function initialState() {
    const resources = createResources(carry?.resources, floorNumber);
    const run = carry?.run ?? createRun(session);
    resources.state.secured = session.funds;
    const stats = { elapsed: 0, dashes: 0, enemiesDefeated: 0, damageTaken: 0, roomsCleared: 0 };
    const solids = [...layout];
    const player = createPlayer(room.playerSpawn);
    const visited = new Map<string, Set<Enemy>>();
    const damageEvents: DamageEvent[] = [];
    const deathSounds: Enemy["definition"]["deathSound"][] = [];
    const enemies = createEnemies([], crawler, enemy => {
      deathSounds.push(enemy.definition.deathSound);
      for (const owner of rooms) {
        if (visited.get(owner.instanceId)?.delete(enemy)) {
          stats.enemiesDefeated++;
          const nav = navigation.get(owner)!;
          loot.drop(enemy.position, owner, nav);
          gear.drop(enemy.position, owner, nav);
          break;
        }
      }
    }, hit => damageEvents.push(hit));
    const combatRandom = createFloorRandom({
      ...generationVersions, expeditionSeed: ((floor?.seed ?? 0) ^ 0x375bd182) >>> 0,
      floorIndex: floor?.floorIndex ?? 0,
    }).random;
    const simulation = createSimulation(player, motion);
    const melee = createMelee(enemies, motion.castCover, motion.moveEnemy, combatRandom);
    const shots = createProjectiles(undefined, undefined, motion.castCover, enemies, combatRandom, motion.moveEnemy);
    if (carry) {
      shots.primaryAmmo.reserve = carry.reserve;
      shots.pistolAmmo.reserve = carry.pistolReserve;
    }
    const saved = carry?.loadout ?? initialLoadout(session.deploy(), session.preparation.selected);
    if (!carry) saved.bag.pack.protectStacks();
    const loadout = createLoadout(shots, saved, selected => {
      const values = effectiveStats(saved.bag.equipped, selected);
      player.maxHealth = values.maxHealth;
      player.health = Math.min(player.health, player.maxHealth);
      player.armor = values.armor;
      const { energy } = simulation.dash;
      energy.maximum = values.maxEnergy;
      energy.current = Math.min(energy.current, energy.maximum);
      energy.regenPerSecond = values.energyRegen;
      if (selected >= 0 && selected < 3) shots.applyStats(values.ranged);
      melee.applyStats(values.blade);
    });
    const loot = createLoot(random, player, shots, simulation.dash.energy, saved.bag.equipped);
    // Loot rolls never consume generation or proximity pickup randomness.
    const gear = createGearLoot(loadout, gearRandom(floor?.seed, floor?.floorIndex), resources.award);
    gear.supply(room, navigation.get(room)!);
    const waves = new Map<Room, ReturnType<typeof createWaves>>();
    function visit(r: Room) {
      if (visited.has(r.instanceId)) return;
      const group = r.encounter ? new Set<Enemy>() : enemies.spawnGroup(r.enemySpawns);
      visited.set(r.instanceId, group);
      if (r.initialLoot) {
        resources.award("exploration", r.instanceId);
        for (const position of r.lootSpawns ?? []) {
          gear.spawn(position, "optional");
          loot.active.add({ position: { ...position }, definition: { ...r.initialLoot } });
        }
      }
      if (r.encounter) {
        waves.set(r, createWaves(r, r.encounter, navigation.get(r)!, enemies, group, solids, cleared => {
          stats.roomsCleared++;
          if (cleared.mandatoryEncounter !== false) resources.award("objective", cleared.instanceId);
          if (cleared.encounter!.waves.length > 1) resources.award("difficult", cleared.instanceId);
          onRoomCleared(cleared);
        }));
      }
    }
    visit(room);
    const enemyShots = createEnemyShots(motion.castCover);
    if (!carry) {
      player.health = player.maxHealth;
      simulation.dash.energy.current = simulation.dash.energy.maximum;
    } else {
      player.health = carry.health;
      simulation.dash.energy.current = carry.energy;
      simulation.dash.energy.delay = carry.regenDelay;
    }
    return { damageEvents, deathSounds, run, resources, melee, loadout, gear, current: room, stats, loot, solids, waves, visit, visited, player, enemies, shots, enemyShots, simulation, dash: simulation.dash };
  }

  let world = initialState();
  let state: "Playing" | "Paused" | "Defeated" | "Victorious" = "Playing";

  function stats() {
    const totals = { ...world.stats, ...world.shots.stats, pickups: world.loot.collected + world.gear.collected };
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

  function objectiveReady() {
    const pad = padStatus(destination?.transition ?? destination?.extraction);
    return !!(pad?.inRange && pad.unlocked);
  }

  function gearTarget(cursor?: Point) {
    if (state !== "Playing" || objectiveReady()) return;
    return world.gear.pending ?? world.gear.nearest(world.player.position, world.solids, cursor);
  }

  function finish(extracted: boolean) {
    const { run, loadout, resources, simulation, shots } = world;
    state = extracted ? "Victorious" : "Defeated";
    simulation.cancelDash();
    shots.cancelReload();
    run.finish(extracted, loadout.bag, resources.state);
    loadout.bag.restore(session.bag);
    loadout.reconcile();
  }

  let crawlerAttacked = false;
  let meleeSwing = false, meleeHit = false;
  let spitterAttacked = false;
  function advance(
    seconds: number, movement: Movement, consumeFire: () => boolean,
    consumeReload?: () => boolean, consumeJump?: () => boolean, consumeMelee?: () => boolean,
    consumeSelection?: () => Selection | undefined,
  ) {
    meleeSwing = meleeHit = crawlerAttacked = spitterAttacked = false;
    world.damageEvents.length = 0;
    world.deathSounds.length = 0;
    world.shots.bursts.length = 0;
    if (state !== "Playing") return 1;
    const { player, enemies, shots, enemyShots, simulation } = world;
    const alpha = simulation.advance(seconds, movement, (dt, startedDash) => {
      world.resources.tick();
      world.stats.elapsed += dt;
      if (startedDash) world.stats.dashes++;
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
      const { loadout, melee } = world;
      const request = consumeSelection?.();
      loadout.tick(melee.busy ? undefined : request);
      const quick = consumeMelee?.() ?? false;
      const firing = consumeFire();
      const reload = consumeReload?.();
      const strike = quick || (loadout.selected === 3 && firing);
      const busy = melee.beginTick(!loadout.switching && loadout.bag.equipped.has(3) && strike);
      const ready = loadout.ranged && !loadout.switching;
      const hits = shots.stats.hits;
      shots.step(player, ready && firing && !busy, dt, ready && reload);
      const strikeResult = world.melee.resolve(player, shots.stats.hits !== hits);
      if (strikeResult !== undefined) meleeSwing = true;
      if (strikeResult) meleeHit = true;
      waves?.afterDamage();
      if (waves) motion.setLocked(next, !!waves.barriers);
      const before = player.health;
      enemyShots.step(player, simulation.previous, dt);
      // Coalesce simultaneous strikes without skipping later simulation ticks.
      const attacks = stepAttacks(local, player, motion.castCover, dt,
        hit => damagePlayer(player, hit.damage), enemyShots.launch);
      crawlerAttacked ||= attacks.swipe;
      spitterAttacked ||= attacks.spit;
      world.stats.damageTaken += before - player.health;
      world.loot.step(dt, world.solids);
      if (player.health > 0) world.gear.step(player.position, world.solids, objectiveReady());
    }, consumeJump);
    if (player.health === 0) {
      finish(false);
      onPlayerDeath();
    }
    return alpha;
  }

  return {
    get outcome() { return world.run.outcome; },
    get resources() { return world.resources.state; },
    get rewardFeedback() { return world.resources.feedback; },
    get state() { return state; },
    get stats() { return stats(); },
    get dashes() { return world.stats.dashes; },
    get damageTaken() { return world.stats.damageTaken; },
    get extraction() { return padStatus(destination?.extraction); },
    get transition() { return padStatus(destination?.transition); },
    transitionState(): FloorCarry | undefined {
      const pad = padStatus(destination?.transition);
      if (state !== "Playing" || world.player.health <= 0 || !pad?.unlocked || !pad.inRange) return;
      const { energy } = world.dash;
      const reserve = world.shots.primaryAmmo.reserve;
      return {
        run: world.run, resources: structuredClone(world.resources.state), nextFloor: floorNumber + 1,
        health: world.player.health, energy: energy.current, loadout: world.loadout.snapshot(), reserve,
        pistolReserve: world.shots.pistolAmmo.reserve,
        regenDelay: energy.delay, stats: stats(),
      };
    },
    extract() {
      if (state !== "Playing" || world.player.health <= 0) return false;
      const pad = padStatus(destination?.extraction);
      if (!pad?.unlocked || !pad.inRange) return false;
      if (world.run.outcome) return false;
      world.resources.award("extraction", world.current.instanceId);
      finish(true);
      return true;
    },
    get energy() { return world.dash.energy; },
    setDash(held: boolean) {
      if (state === "Playing") world.dash.setHeld(held);
    },
    setPaused(paused: boolean) {
      if (state !== "Playing" && state !== "Paused") return;
      if (paused) {
        world.simulation.cancelDash();
        world.gear.cancel();
      }
      else {
        world.loadout.reconcile();
        if (!world.loadout.bag.equipped.has(3)) world.melee.cancel();
      }
      state = paused ? "Paused" : "Playing";
    },
    dropItem(from: Location) {
      if (state !== "Paused") return "Open inventory to drop items";
      return world.gear.dropFromInventory(from, world.player.position, world.solids);
    },
    get gear() { return world.gear; },
    gearTarget,
    get pickups() { return world.loot.active; },
    get pickupFeedback() { return world.loot.feedback; },
    get waveStatus() { return world.waves.get(world.current)?.status; },
    get solids(): readonly Block[] { return world.solids; },
    get barriers() { return world.waves.get(world.current)?.barriers; },
    get currentRoom() { return world.current; },
    get visitedRooms(): ReadonlyMap<string, ReadonlySet<Enemy>> { return world.visited; },
    get player() { return world.player; },
    get previous() { return world.simulation.previous; },
    get enemies() { return world.enemies.active; },
    get meleeArc() { return state === "Playing" ? world.melee.arc : undefined; },
    get windingUp() { return state === "Playing" && world.melee.windingUp; },
    get loadout() { return world.loadout; },
    get weapon() { return world.shots.weapon; },
    get ammo() { return world.shots.ammo; },
    get enemyShots() { return world.enemyShots.active; },
    get spitterAttacked() { return spitterAttacked; },
    get crawlerAttacked() { return crawlerAttacked; },
    get deathSounds() { return world.deathSounds; },
    get damageEvents() { return world.damageEvents; },
    get meleeSwing() { return meleeSwing; },
    get meleeHit() { return meleeHit; },
    get flames() { return world.shots.flames; },
    get bursts() { return world.shots.bursts; },
    get launches() { return world.shots.launches; },
    get shotgunShots() { return world.shots.shotgunShots; },
    get laserShots() { return world.shots.laserShots; },
    targetUnderPointer(top: Required<ActorPosition>, floor: Required<ActorPosition>) {
      return projectileHit(top, floor, top.y, motion.castCover, world.enemies.active, floor.y)?.point ?? floor;
    },
    get impacts() { return world.shots.impacts; },
    get impact() { return world.shots.impact; },
    get shots() { return world.shots.active; },
    advance,
    dispose: motion.dispose,
    reset() {
      for (const r of rooms) motion.setLocked(r, false);
      carry = undefined;
      meleeSwing = meleeHit = crawlerAttacked = spitterAttacked = false;
      world = initialState();
      state = "Playing";
    },
  };
}
