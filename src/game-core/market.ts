import { createPreparation } from "./preparation";
import { createBackpack, starterBackpack, type Gear } from "./backpack";
import type { EquipmentInstance } from "./items";
import { emptyBalance } from "./resources";

type Key = EquipmentInstance["definition"];
export const prices: Record<Key, number> = {
  optic: 24, phaseChip: 30, relay: 36, energyCore: 48, pistol: 60, blade: 48,
  helmet: 36, boots: 36, vest: 72, rifle: 96, shotgun: 96, grenadeLauncher: 120, flamethrower: 120,
};
const improvement: Record<Key, string> = {
  optic: "criticalChance", phaseChip: "reloadSpeed", relay: "energyRegen",
  energyCore: "maxEnergy", helmet: "armor", boots: "maxHealth", vest: "armor",
  pistol: "damage", blade: "damage", rifle: "damage", shotgun: "damage", grenadeLauncher: "damage", flamethrower: "damage",
};
const tiers = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };
export const upgradeCosts = [
  { scrap: 2, cores: 0 }, { scrap: 4, cores: 0 }, { scrap: 12, cores: 4 },
];

export function quote(item: Gear) {
  const key = item.definition as Key;
  const tier = tiers[item.rarity ?? "common"];
  return {
    sale: Math.floor(prices[key] * (tier + 1) / 5),
    salvage: tier * 2,
    cores: tier === tiers.legendary ? 1 : 0,
    upgrade: upgradeCosts[item.upgradeLevel ?? 0],
    attribute: improvement[key],
  };
}

export function createMarket(bag = starterBackpack(), funds = emptyBalance()) {
  // Deploy a copy so expedition drops and losses cannot change secured stock.
  function deploy() {
    const copy = createBackpack(bag.make);
    copy.restore(bag);
    return copy;
  }

  function buy(name: string) {
    if (!Object.hasOwn(prices, name)) return "Unknown listing";
    const key = name as Key;
    const cost = prices[key];
    if (funds.credits < cost) return "Insufficient credits";
    if (bag.pack.add(bag.make(key))) return "Backpack full";
    funds.credits -= cost;
    return "";
  }

  function trade(action: "sell" | "dismantle" | "upgrade", id: string) {
    const slot = bag.pack.slots.find(s => "instanceId" in s.item && s.item.instanceId === id);
    if (!slot || !("instanceId" in slot.item) || !Object.hasOwn(prices, slot.item.definition))
      return "Item unavailable";
    const { item, x, y } = slot;
    const q = quote(item);
    if (action === "upgrade") {
      if (!q.upgrade) return "Maximum level reached";
      if (funds.scrap < q.upgrade.scrap) return "Insufficient scrap";
      if (funds.cores < q.upgrade.cores) return "Insufficient upgrade cores";
      bag.pack.upgrade(id, q.attribute);
      funds.scrap -= q.upgrade.scrap;
      funds.cores -= q.upgrade.cores;
      return "";
    }
    if (action !== "sell" && action !== "dismantle") return "Unknown action";
    if (Object.keys(item.attachments ?? {}).length) return "Remove attachments first";
    bag.pack.remove(x, y);
    if (action === "sell") funds.credits += q.sale;
    else {
      funds.scrap += q.salvage;
      funds.cores += q.cores;
    }
    return "";
  }
  return { bag, funds, deploy, buy, trade, preparation: createPreparation(bag) };
}
export type Market = ReturnType<typeof createMarket>;
