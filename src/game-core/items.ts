import { rollEquipment, type EquipmentRoll } from "./rarity";
import type { ItemDefinition } from "./inventory";

export type AttachmentSlot = "optic" | "chip";

export const itemCatalog = {
  fieldKit: { kind: "consumable", width: 1, height: 1, stackLimit: 5 },
  scrap: { kind: "material", width: 1, height: 1, stackLimit: 99 },
  optic: { kind: "equipment", category: "attachment", slot: "optic", width: 1, height: 1 },
  phaseChip: { kind: "equipment", category: "attachment", slot: "chip", width: 1, height: 1 },
  relay: { kind: "equipment", category: "accessory", width: 1, height: 1 },
  energyCore: { kind: "equipment", category: "core", width: 1, height: 1 },
  pistol: { kind: "equipment", category: "sidearm", slots: ["optic"], width: 2, height: 1 },
  blade: { kind: "equipment", category: "melee", width: 2, height: 1 },
  helmet: { kind: "equipment", category: "helmet", width: 2, height: 2 },
  boots: { kind: "equipment", category: "boots", width: 2, height: 2 },
  vest: { kind: "equipment", category: "bodyArmor", width: 2, height: 3 },
  rifle: { kind: "equipment", category: "largeWeapon", slots: ["optic", "chip"], width: 4, height: 2 },
  flamethrower: { kind: "equipment", category: "largeWeapon", slots: ["optic", "chip"], width: 4, height: 2 },
  shotgun: { kind: "equipment", category: "largeWeapon", slots: ["optic", "chip"], width: 4, height: 2 },
  grenadeLauncher: { kind: "equipment", category: "largeWeapon", slots: ["optic", "chip"], width: 4, height: 2 },
} as const satisfies Record<string, ItemDefinition & { category?: string; slot?: AttachmentSlot; slots?: readonly AttachmentSlot[] }>;

type Catalog = typeof itemCatalog;
type EquipmentKey = {
  [K in keyof Catalog]: Catalog[K]["kind"] extends "equipment" ? K : never
}[keyof Catalog];

export interface EquipmentInstance extends EquipmentRoll {
  readonly definition: EquipmentKey;
  readonly instanceId: string;
}

// Share one sequence across all floors and containers in a session.
export function createEquipmentFactory() {
  let nextId = 1;
  return (definition: EquipmentKey, random?: () => number): EquipmentInstance => {
    if (itemCatalog[definition]?.kind !== "equipment")
      throw new RangeError("Expected equipment definition");
    const roll: EquipmentRoll = random ? rollEquipment(itemCatalog[definition].category, random)
      : { rarity: "common", attributes: {} };
    return { definition, instanceId: `gear-${nextId++}`, ...roll };
  };
}
