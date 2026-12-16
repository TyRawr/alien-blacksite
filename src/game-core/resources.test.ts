import { expect, test } from "vitest";
import { createResources } from "./resources";
import { createEncounter } from "./encounter";
import { testRoom } from "./room";
import { tickSeconds } from "./time";

test("each source pays once per event and floor, without changing secured funds", () => {
  const first = createResources();
  first.state.secured.credits = 90;
  for (const source of ["crate", "exploration", "objective", "difficult", "rareLoot", "extraction"] as const) {
    first.award(source, "A");
    first.award(source, "A");
  }
  expect(first.state.history).toHaveLength(6);
  expect(first.state.pending).toEqual({ credits: 75, scrap: 9, cores: 3 });
  const second = createResources(first.state, 1);
  second.award("objective", "A");
  expect(second.state.pending.credits).toBe(100);
  expect(second.state.secured).toEqual({ credits: 90, scrap: 0, cores: 0 });
  expect(first.state.pending.credits).toBe(75);
});

test("rare loot requires successful pickup and cannot pay again after dropping", ({ onTestFinished }) => {
  const game = createEncounter({ ...testRoom, enemySpawns: [] }, () => {});
  onTestFinished(game.dispose);
  const { bag } = game.loadout;
  const item = bag.make("helmet", () => .985);
  const entry = { item, position: { ...game.player.position }, crate: false };
  game.gear.active.add(entry);
  bag.pack.add({ definition: "scrap", quantity: 9999 });
  function take(target: typeof entry | ReturnType<typeof game.gearTarget>) {
    game.gear.press(target);
    game.gear.release();
    game.advance(tickSeconds, { right: 0, up: 0 }, () => false);
  }
  take(entry);
  expect(game.resources.pending.cores).toBe(0);
  for (const slot of bag.pack.slots) {
    if ("quantity" in slot.item) bag.pack.remove(slot.x, slot.y, slot.item.quantity);
  }
  take(entry);
  expect(game.resources.pending.cores).toBe(1);
  game.setPaused(true);
  const slot = bag.pack.slots.find(s => "instanceId" in s.item && s.item.instanceId === item.instanceId)!;
  game.dropItem(slot);
  game.setPaused(false);
  take([...game.gear.active].find(g => g.playerDropped)!);
  expect(game.gear.active.size).toBe(1);
  expect(game.resources.pending.cores).toBe(1);
});
