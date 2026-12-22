import { arrivalDelay } from "./game-core/waves";
import { rifleEncounter } from "./game-core/test-kit";
import { createFacility } from "./game-core/facility";
import { expect, test } from "vitest";
import html from "../index.html?raw";
import { damagePlayer } from "./game-core/player";
import { testRoom } from "./game-core/room";
import { createHud } from "./hud";

function setup(room = testRoom, random = () => 0) {
  const game = rifleEncounter(room, () => {}, [], undefined, random);
  const elements = new Map<string, {
    value: string | number;
    textContent: string;
    hidden: boolean;
    attributes: Set<string>;
  }>();
  // Resolve the real template IDs without requiring a browser DOM.
  for (const [, id] of html.matchAll(/id="([^"]+)"/g)) {
    const attributes = new Set<string>();
    const element = {
      value: "", textContent: "", hidden: false, attributes,
      hasAttribute: (name: string) => attributes.has(name),
      toggleAttribute: (name: string, on: boolean) => on ? attributes.add(name) : attributes.delete(name),
    };
    elements.set(id, element);
  }
  const get = (id: string) => elements.get(id)!;
  const update = createHud({ querySelector: (selector: string) => get(selector.slice(1)) } as Document);
  update(game);
  return { game, get, sync: () => update(game) };
}

const idle = { up: 0, right: 0 };
const tick = 1 / 60;

test("health, energy, active state and restart follow the live encounter", () => {
  const { game, get, sync } = setup({ ...testRoom, obstacles: [], enemySpawns: [] });
  expect(get("health").value).toBe("100 / 100");
  expect(get("ability").value).toBe("Ready");
  damagePlayer(game.player, 30);
  game.setDash(true);
  game.advance(.1, { right: -1, up: 1 }, () => false);
  sync();
  expect(get("health").value).toBe("70 / 100");
  expect(get("health-bar").value).toBe(70);
  expect(get("energy").value).toBe("75 / 100");
  expect(get("energy-bar").value).toBe(75);
  expect(get("ability").value).toBe("Dashing");
  expect(get("hud").attributes.has("data-active")).toBe(true);
  game.advance(1, { right: 1, up: -1 }, () => false);
  game.advance(2, { right: -1, up: 1 }, () => false);
  game.advance(1, { right: 1, up: -1 }, () => false);
  sync();
  expect(get("ability").value).toBe("Release Shift");
  expect(get("hud").attributes.has("data-active")).toBe(false);
  game.setDash(false);
  game.energy.current = 10;
  sync();
  expect(get("ability").value).toBe("Charging");
  game.reset();
  sync();
  expect(get("ability").value).toBe("Ready");
  expect(get("health-bar").value).toBe(100);
  expect(get("energy-bar").value).toBe(100);
});

test("weapon and ammunition track partial reloads, exhaustion and reset", () => {
  const { game, get, sync } = setup();
  expect(get("weapon").textContent).toBe(game.weapon.name);
  expect(get("reload-bar").hidden).toBe(true);
  game.advance(tick, idle, () => true);
  game.advance(tick, idle, () => false, () => true);
  game.advance(0.9, idle, () => false);
  sync();
  expect(get("magazine").value).toBe("29");
  expect(get("reserve").value).toBe("120");
  expect(get("reload-bar").hidden).toBe(false);
  expect(get("reload-bar").value).toBe(50);
  expect(get("ammo-status").value).toBe("Reloading 0.9s");
  game.advance(0.9, idle, () => false);
  sync();
  expect(get("reload-bar").hidden).toBe(true);
  expect(get("ammo-status").value).toBe("");
  expect(get("magazine").value).toBe("30");
  expect(get("reserve").value).toBe("119");
  game.advance(30, idle, () => true);
  sync();
  expect(get("ammo-status").value).toBe("Out of ammo");
  game.reset();
  sync();
  expect(get("ammo-status").value).toBe("");
  expect(get("reserve").value).toBe("120");
  expect(get("magazine").value).toBe("30");
});

test("HUD shows the intermission and clears its completion message", () => {
  const [room] = createFacility("combat");
  const { game, sync, get } = setup(room);
  game.player.aim = { x: 0, z: 1 };
  for (const count of [3, 5]) {
    game.advance(tick + arrivalDelay, idle, () => false);
    for (const enemy of game.enemies) {
      enemy.state = "AttackRecovery";
      enemy.attackRemaining = 1;
      enemy.position = { x: 7, z: -5.5 };
      enemy.health = 25;
    }
    game.advance(count / 10, idle, () => true);
    sync();
    expect(get("waves").value).toBe(count === 3 ? "Wave 1/2 · 0 left · Next in 2s" : "Room cleared");
    game.advance(2, idle, () => false);
  }
  sync();
  expect(get("waves").value).toBe("");
});

test("resource feedback reports the actual gain and expires", () => {
  const { game, sync, get } = setup({
    ...testRoom, playerSpawn: { x: 0, z: 0 }, enemySpawns: [{ x: 0, z: 2 }],
  }, () => 0.8);
  game.player.aim = { x: 0, z: 1 };
  damagePlayer(game.player, 10);
  game.ammo.reserve = game.weapon.maxReserve;
  game.advance(0.5, idle, () => true);
  game.player.position = { ...[...game.pickups][0].position };
  game.advance(tick, idle, () => false);
  sync();
  expect(get("pickup").value).toBe("+10 health");
  game.advance(1.6, idle, () => false);
  sync();
  expect(get("pickup").value).toBe("");
});

test("loadout HUD marks the active slot, switching, pistol reserve and melee", ({ onTestFinished }) => {
  const { game, get, sync } = setup({ ...testRoom, enemySpawns: [] });
  onTestFinished(game.dispose);
  const { bag } = game.loadout;
  const pistol = bag.pack.slots.find(s => s.item.definition === "pistol")!;
  expect(bag.transfer(pistol)).toBe("");
  const no = () => false;
  game.advance(tick, idle, no, no, no, no, () => 2);
  sync();
  expect(get("loadout").value).toContain("[3 pistol]");
  expect(get("ammo-status").value).toBe("Switching to Sidearm");
  expect(get("reserve").value).toBe("108");
  game.advance(0.3, idle, no);
  game.advance(tick, idle, no, no, no, no, () => 3);
  game.advance(0.3, idle, no);
  sync();
  expect(get("weapon").textContent).toBe("Blade");
  expect(get("magazine").value).toBe("–");
  expect(get("ammo-status").value).toBe("LMB · Strike");
});

test("supply crate feedback names the source and pending payout", ({ onTestFinished }) => {
  const { game, sync, get } = setup();
  onTestFinished(game.dispose);
  game.gear.press(game.gearTarget());
  game.advance(tick, idle, () => false);
  sync();
  expect(get("reward").value).toBe("Supply crate · +3 scrap");
  expect(game.resources.pending.scrap).toBe(3);
  expect(game.resources.secured.scrap).toBe(0);
});

test("switching to a shotgun shows its slot, shell count and reload time", ({ onTestFinished }) => {
  const { game, get, sync } = setup({ ...testRoom, enemySpawns: [] });
  onTestFinished(game.dispose);
  const { bag } = game.loadout;
  bag.equipped.set(1, bag.make("shotgun"));
  const no = () => false;
  game.advance(tick, idle, no, no, no, no, () => 1);
  sync();
  expect(get("loadout").value).toContain("[2 shotgun]");
  expect(get("ammo-status").value).toBe("Switching to Shotgun");
  expect(get("magazine").value).toBe("4");
  game.advance(.25, idle, no);
  game.advance(tick, idle, () => true);
  expect(game.shotgunShots).toBe(1);
  game.advance(tick, idle, no, () => true);
  sync();
  expect(get("magazine").value).toBe("3");
  expect(get("ammo-status").value).toBe("Reloading 2.1s");
});

test("launcher HUD names the slot and updates the loaded count", ({ onTestFinished }) => {
  const { game, get, sync } = setup({ ...testRoom, enemySpawns: [] });
  onTestFinished(game.dispose);
  const { bag } = game.loadout;
  bag.equipped.set(1, bag.make("grenadeLauncher"));
  const no = () => false;
  game.advance(tick, idle, no, no, no, no, () => 1);
  sync();
  expect(get("loadout").value).toContain("[2 launcher]");
  expect(get("ammo-status").value).toBe("Switching to Grenade launcher");
  expect(get("magazine").value).toBe("4");
  game.advance(.25, idle, no);
  game.advance(tick, idle, () => true);
  sync();
  expect(get("magazine").value).toBe("3");
  expect(game.launches).toBe(1);
});

test("flamethrower displays remaining fuel while firing", ({ onTestFinished }) => {
  const { game, get, sync } = setup({ ...testRoom, enemySpawns: [] });
  onTestFinished(game.dispose);
  const { bag } = game.loadout;
  bag.equipped.set(1, bag.make("flamethrower"));
  const no = () => false;
  game.advance(tick, idle, no, no, no, no, () => 1);
  game.advance(.25, idle, no);
  game.advance(tick, idle, () => true);
  sync();
  expect(get("magazine").value).toBe("49");
  expect(get("ammo-status").value).toContain("Fuel");
  expect(game.flames.pulses).toBe(1);
});
