import { expect, onTestFinished, test, vi } from "vitest";
import { createBackpack } from "./backpack";
import { createEncounter, type FloorCarry } from "./encounter";
import { createMarket, type Market } from "./market";
import { emptyBalance } from "./resources";
import { testRoom } from "./room";
import { tickSeconds } from "./time";
import { preparationRows } from "../preparation-panel";

const idle = { right: 0, up: 0 };
const no = () => false;
const pad = { ...testRoom.playerSpawn, radius: 1 };
const origin = { x: 0, y: 0 };
function floor(session: Market, carry?: FloorCarry, lift = false, death = vi.fn()) {
  const game = createEncounter({
    ...testRoom, obstacles: [], enemySpawns: [],
    ...(lift ? { transition: pad } : { extraction: pad }),
  }, death, [], undefined, undefined, carry, undefined, session);
  onTestFinished(game.dispose);
  return game;
}

test.each([true, false])("replaced secured equipment survives both results, extracted=%s", extracted => {
  const session = createMarket(createBackpack(), { credits: 9, scrap: 4, cores: 2 });
  const { bag, preparation } = session;
  const owned = bag.make("helmet", () => .997);
  bag.equipped.set(4, owned);
  const death = vi.fn();
  const game = floor(session, undefined, false, death);
  const raid = game.loadout.bag;
  const find = raid.make("helmet", () => .9999);
  expect(raid.equipDrop(find)).toBe(true);
  game.setPaused(true);
  expect(game.dropItem(origin)).toContain("Dropped");
  game.setPaused(false);
  expect(raid.equipped.get(4)).toEqual(find);
  Object.assign(game.resources.pending, { credits: 25, scrap: 3, cores: 1 });
  if (extracted) expect(game.extract()).toBe(true);
  else game.player.health = 0;
  for (let i = 0; i < 3; i++) {
    game.advance(tickSeconds, idle, no);
    expect(game.extract()).toBe(false);
  }
  expect(death).toHaveBeenCalledTimes(extracted ? 0 : 1);
  expect(game.outcome).toMatchObject({ extracted, items: [find], resources: {
    credits: extracted ? 75 : 25, scrap: 3, cores: extracted ? 2 : 1,
  } });
  const expected = extracted ? { credits: 84, scrap: 7, cores: 4 } : { credits: 9, scrap: 4, cores: 2 };
  expect(session.funds).toEqual(expected);
  expect(game.resources.pending).toEqual(emptyBalance());
  expect(bag.equipped.get(4)).toEqual(owned);
  expect(raid.equipped.get(4)).toEqual(owned);
  expect(raid.pack.slots).toHaveLength(0);
  expect(preparation.stash.slots.filter(s => s.item.definition === "helmet").map(s => s.item))
    .toEqual(extracted ? [find] : []);
  game.reset();
  expect(game.outcome).toBeUndefined();
  expect(game.loadout.bag.equipped.get(4)).toEqual(owned);
  expect(game.loadout.bag.pack.slots).toHaveLength(0);
  expect(game.resources.secured).toEqual(expected);
  expect(game.extract()).toBe(true);
  expect(session.funds.credits).toBe(expected.credits + 50);
  expect(preparation.stash.slots.filter(s => s.item.definition === "helmet")).toHaveLength(extracted ? 1 : 0);
});

test("floor handoff banks once even when the same lift state is retried", () => {
  const session = createMarket(createBackpack());
  const first = floor(session, undefined, true);
  const find = first.loadout.bag.make("vest", () => .985);
  first.loadout.bag.pack.add(find);
  first.resources.pending.credits = 25;
  const carry = first.transitionState()!;
  const second = floor(session, carry);
  const retry = floor(session, first.transitionState()!);
  expect(session.funds).toEqual(emptyBalance());
  expect(second.loadout.bag.pack.slots[0].item).toEqual(find);
  expect(second.extract()).toBe(true);
  expect(retry.extract()).toBe(false);
  expect(session.funds).toEqual({ credits: 75, scrap: 0, cores: 1 });
  expect(session.preparation.stash.slots.filter(s => s.item.definition === "vest")).toHaveLength(1);
  expect(session.buy("helmet")).toBe("");
  expect(session.funds.credits).toBe(39);
  second.reset();
  expect(second.loadout.bag.pack.slots.map(s => s.item.definition)).toEqual(["helmet"]);
  expect(second.resources.pending).toEqual(emptyBalance());
});

test("new attachments bank independently of protected hosts and protected mods cannot be copied", () => {
  const session = createMarket(createBackpack());
  const { bag } = session;
  const owned = bag.make("rifle");
  const oldMod = bag.make("optic");
  bag.equipped.set(0, { ...owned, attachments: { optic: oldMod } });
  const game = floor(session);
  const raid = game.loadout.bag;
  expect(raid.detach(0, "optic")).toBe("");
  const found = raid.make("rifle");
  raid.equipped.set(1, found);
  const optic = raid.make("optic", () => .9999);
  const chip = raid.make("phaseChip");
  raid.pack.add(optic);
  raid.pack.add(chip);
  expect(raid.install(0, "optic", optic.instanceId)).toBe("");
  expect(raid.install(1, "optic", oldMod.instanceId)).toBe("");
  expect(raid.install(1, "chip", chip.instanceId)).toBe("");
  expect(game.extract()).toBe(true);
  expect(bag.equipped.get(0)?.attachments).toEqual({ optic: oldMod });
  expect(session.preparation.stash.slots.slice(1).map(s => s.item)).toEqual([
    optic, { ...found, attachments: { chip } },
  ]);
});

test("protected stacks survive sorting, dropping and partial recovery without banking twice", () => {
  const session = createMarket(createBackpack());
  session.bag.pack.add({ definition: "fieldKit", quantity: 3 });
  const game = floor(session);
  const { pack } = game.loadout.bag;
  pack.add({ definition: "fieldKit", quantity: 2 });
  pack.sort();
  const stack = pack.remove(0, 0, 5);
  if (!("quantity" in stack)) throw Error("Expected stack");
  expect(stack.securedQuantity).toBe(3);
  pack.add({ definition: "fieldKit", quantity: 4 });
  pack.add({ definition: "scrap", quantity: 9999 });
  const drop = { position: game.player.position, item: stack, playerDropped: true, crate: false };
  game.gear.active.add(drop);
  game.gear.press(drop);
  game.gear.step(game.player.position, [], false);
  expect(stack).toMatchObject({ quantity: 4, securedQuantity: 2 });
  for (const slot of pack.slots)
    if ("quantity" in slot.item && slot.item.definition === "scrap") pack.remove(slot.x, slot.y, slot.item.quantity);
  game.gear.press(drop);
  game.gear.step(game.player.position, [], false);
  expect(game.extract()).toBe(true);
  expect(game.outcome?.items).toEqual([{ definition: "fieldKit", quantity: 4 }, { definition: "fieldKit", quantity: 2 }]);
  expect(session.bag.pack.slots[0].item).toEqual({ definition: "fieldKit", quantity: 3 });
});

test("overflow is secured and claimable once after a full stash makes space", () => {
  const session = createMarket(createBackpack());
  const { stash, overflow, claim } = session.preparation;
  stash.add({ definition: "scrap", quantity: 99999 });
  const game = floor(session);
  const find = game.loadout.bag.make("optic");
  game.loadout.bag.pack.add(find);
  expect(game.extract()).toBe(true);
  expect(game.outcome?.overflow).toBe(1);
  expect(preparationRows(session)).toContain("Claim secured loot");
  game.reset();
  claim();
  expect(overflow).toEqual([find]);
  stash.remove(0, 0, 99);
  claim();
  claim();
  expect(overflow).toEqual([]);
  expect(stash.slots.filter(s => s.item.definition === "optic").map(s => s.item)).toEqual([find]);
});
