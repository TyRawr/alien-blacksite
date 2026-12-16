import type { createBackpack, Gear } from "./backpack";
import type { InventoryItem } from "./inventory";
import type { Market } from "./market";
import { emptyBalance, type Balance, type ResourceState } from "./resources";

type Bag = ReturnType<typeof createBackpack>;

export interface Outcome {
  extracted: boolean;
  resources: Balance;
  items: InventoryItem[];
  overflow: number;
}

function contents(bag: Bag) {
  return [...bag.equipped.values(), ...bag.pack.slots.map(s => s.item)];
}

// A run owns one settlement across all floors, including retried transitions.
export function createRun(session: Market) {
  const owned = new Set<string>();
  for (const item of contents(session.bag)) {
    if (!("instanceId" in item)) continue;
    owned.add(item.instanceId);
    for (const mod of Object.values(item.attachments ?? {})) if (mod) owned.add(mod.instanceId);
  }
  let outcome: Outcome | undefined;

  function finds(bag: Bag) {
    const items: InventoryItem[] = [];
    for (const item of contents(bag)) {
      if ("quantity" in item) {
        const quantity = item.quantity - (item.securedQuantity ?? 0);
        if (quantity > 0) items.push({ definition: item.definition, quantity });
        continue;
      }
      // Mods on protected hosts bank separately. A protected mod stays with
      // the original kit even if installed on a newly recovered host.
      const copy: Gear = structuredClone(item);
      const mods = copy.attachments;
      delete copy.attachments;
      for (const slot of ["chip", "optic"] as const) {
        const mod = mods?.[slot];
        if (!mod || owned.has(mod.instanceId)) continue;
        if (owned.has(copy.instanceId)) items.push(mod);
        else (copy.attachments ??= {})[slot] = mod;
      }
      if (!owned.has(copy.instanceId)) items.push(copy);
    }
    return items;
  }

  function finish(extracted: boolean, bag: Bag, state: ResourceState) {
    if (outcome) return outcome;
    const items = finds(bag);
    const resources = { ...state.pending };
    let overflow = 0;
    if (extracted) {
      for (const item of items) overflow += session.preparation.deposit(item);
      for (const key of Object.keys(resources) as (keyof Balance)[]) session.funds[key] += resources[key];
    }
    Object.assign(state.pending, emptyBalance());
    outcome = { extracted, resources, items, overflow };
    return outcome;
  }

  return { session, finish, get outcome() { return outcome; } };
}
