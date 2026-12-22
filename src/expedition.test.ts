import { arrivalDelay } from "./game-core/waves";
import { expect, test, vi } from "vitest";
import { generateFloor, previewExpedition } from "./expedition";
import { createEncounter } from "./game-core/encounter";
import { createFacility } from "./game-core/facility";
import { aimAt, damagePlayer } from "./game-core/player";
import { tickSeconds } from "./game-core/time";
import * as population from "./game-core/population";

test("numeric replay, fresh random refreshes and explicit room previews", ({ onTestFinished }) => {
  const random = vi.spyOn(crypto, "getRandomValues")
    .mockImplementationOnce(values => { (values as Uint32Array)[0] = 42; return values; })
    .mockImplementationOnce(values => { (values as Uint32Array)[0] = 12345; return values; });
  onTestFinished(() => random.mockRestore());
  const first = previewExpedition("");
  const second = previewExpedition("?seed=random");
  expect(first.notice).toBe("Seed 42 · G1 C1 · Floor 1/2");
  expect(first).toEqual(previewExpedition("?seed=42"));
  expect(second).toEqual(previewExpedition("?seed=12345"));
  expect(first.rooms.map(r => r.origin)).not.toEqual(second.rooms.map(r => r.origin));
  expect(previewExpedition("?room=entry&rotation=90&seed=42", true).rooms).toEqual(createFacility("entry", 90));
  expect(previewExpedition("?room=entry&seed=42")).toEqual(first);
  expect(previewExpedition("?fixed=1").rooms).toEqual(createFacility());
  expect(random).toHaveBeenCalledTimes(2);
});

test("invalid seeds and generation failure select a complete fixed map with a warning", ({ onTestFinished }) => {
  for (const seed of ["", "-1", "1.5", "0xff", "4294967296"]) {
    expect(previewExpedition("?seed=" + seed).notice).toMatch(/Invalid seed/);
  }
  const populate = vi.spyOn(population, "populateFloor").mockImplementationOnce(() => { throw new Error("rejected"); });
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => { populate.mockRestore(); error.mockRestore(); });
  const fallback = previewExpedition("?seed=0");
  expect(fallback.notice).toMatch(/Seed 0 failed/);
  expect(fallback.rooms).toEqual(createFacility());
  expect(error).toHaveBeenCalledOnce();
});

test("seed 11 traverses repeated junctions, survives branch restart and extracts without the second branch", ({ onTestFinished }) => {
  const { rooms } = previewExpedition("?seed=11&floors=1");
  const [entry, a, b, final, branch] = rooms;
  const no = () => false;
  const game = createEncounter(entry, no, rooms.slice(1), undefined, () => 0);
  onTestFinished(game.dispose);
  const idle = { right: 0, up: 0 };
  const east = { right: 1, up: -1 };
  const south = { right: -1, up: -1 };
  const north = { right: 1, up: 1 };

  // Start at each doorway's interior approach, then cross with normal movement.
  function cross(x: number, z: number, direction: typeof idle, target: typeof entry) {
    game.player.position = { x, z };
    game.advance(0.8, direction, no);
    expect(game.currentRoom).toBe(target);
  }
  function clear() {
    for (const [i, wave] of game.currentRoom.encounter!.waves.entries()) {
      if (i) game.advance(game.currentRoom.encounter!.delay, idle, no);
      game.advance(arrivalDelay, idle, no);
      expect(game.enemies.size).toBe(wave.quantity);
      for (const enemy of game.enemies) {
        game.shots.add({ position: { ...enemy.position }, previous: { ...enemy.position },
          velocity: { x: 1, z: 0 }, height: 0.9, remaining: 1, damage: 100 });
      }
      game.advance(tickSeconds, idle, no);
    }
    expect(game.waveStatus?.phase).toBe("Cleared");
    expect(game.barriers).toBeUndefined();
  }
  function checkRestart() {
    game.reset();
    expect(game.currentRoom).toBe(entry);
    expect(game.visitedRooms.size).toBe(1);
    expect(game.extraction?.unlocked).toBe(false);
    expect(game.player.health).toBe(100);
    expect(game.stats.roomsCleared).toBe(0);
    expect([game.enemies.size, game.shots.size, game.enemyShots.size, game.pickups.size]).toEqual([0, 0, 0, 0]);
  }

  for (let run = 0; run < 2; run++) {
    cross(6, 0, east, a);
    expect(game.barriers).toHaveLength(3);
    clear();
    cross(16, -10, south, branch);
    expect(game.barriers).toHaveLength(1);
    expect(game.resources.pending.scrap).toBe(6);
    expect(game.pickups.size).toBe(1);
    if (run === 0) {
      damagePlayer(game.player, 100);
      game.advance(tickSeconds, idle, no);
      expect(game.state).toBe("Defeated");
      checkRestart();
    }
  }
  clear();
  const spare = branch.sockets.find(s => !s.open)!;
  game.player.position = { ...spare.entry };
  aimAt(game.player, spare);
  game.advance(tickSeconds, south, () => true);
  game.advance(0.6, south, no);
  expect(game.shots.size).toBe(0);
  expect(game.player.position.z).toBeGreaterThan(spare.z);
  cross(16, -14, north, a);
  expect(game.waveStatus?.phase).toBe("Cleared");
  cross(26, -4, east, b);
  expect(game.waveStatus?.phase).toBe("Active");
  clear();
  expect(game.extraction?.unlocked).toBe(false);
  cross(36, -14, south, final);
  clear();
  expect(game.visitedRooms.has("branch-1")).toBe(false);
  game.player.position = { ...final.extraction! };
  game.advance(tickSeconds, idle, no);
  expect(game.extract()).toBe(true);
  expect(game.extract()).toBe(false);
  const hard = [a, b, final].filter(r => r.encounter!.waves.length > 1);
  expect(game.resources.secured).toEqual({ credits: 125, scrap: 6, cores: hard.length + 1 });
  expect(game.resources.pending).toEqual({ credits: 0, scrap: 0, cores: 0 });
  expect(game.state).toBe("Victorious");
  checkRestart();
});

test("floor two replays independently of first-floor activity and physical height", () => {
  const second = generateFloor(3, 1);
  expect(second.rooms.filter(r => r.extraction)).toHaveLength(1);
  expect(second.rooms.some(r => r.transition)).toBe(false);
  const first = previewExpedition("?seed=3");
  expect(first.floorIndex).toBe(0);
  expect(first.rooms.filter(r => r.transition)).toHaveLength(1);
  expect(first.rooms.some(r => r.extraction)).toBe(false);
  first.rooms[0].playerSpawn.x += 1;
  expect(generateFloor(3, 1)).toEqual(second);
  expect(() => generateFloor(3, 2)).toThrow(/outside expedition/);
});
