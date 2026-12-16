const tiers = [
  { rarity: "common", below: 0.9246, bonuses: 0 },
  { rarity: "uncommon", below: 0.9746, bonuses: 1 },
  { rarity: "rare", below: 0.9946, bonuses: 2 },
  { rarity: "epic", below: 0.9996, bonuses: 3 },
  { rarity: "legendary", below: 1, bonuses: 3 },
] as const;

const ranged = { pool: ["damage", "reloadSpeed", "accuracy", "criticalChance"], effect: "refundOnCriticalHit" };
const defense = { pool: ["armor", "maxHealth", "maxEnergy", "energyRegen"], effect: "shieldOnLowHealth" };
const profiles = {
  largeWeapon: ranged,
  sidearm: ranged,
  attachment: ranged,
  melee: { pool: ["damage", "attackSpeed", "reach", "criticalChance"], effect: "healOnMeleeKill" },
  helmet: defense,
  bodyArmor: defense,
  boots: defense,
  core: defense,
  accessory: { pool: ["maxHealth", "maxEnergy", "energyRegen", "criticalChance"], effect: "energyOnKill" },
} as const;

export interface EquipmentRoll {
  upgradeLevel?: number;
  rarity: typeof tiers[number]["rarity"];
  attributes: Record<string, number>;
  effect?: string;
}

export function rollEquipment(category: keyof typeof profiles, random: () => number): EquipmentRoll {
  function draw() {
    const value = random();
    if (!(value >= 0 && value < 1)) throw new RangeError("Expected a random value in [0, 1)");
    return value;
  }

  const chance = draw();
  const tier = tiers.find(t => chance < t.below)!;
  const profile = profiles[category];
  const available = [...profile.pool];
  const roll: EquipmentRoll = { rarity: tier.rarity, attributes: {} };
  for (let i = 0; i < tier.bonuses; i++) {
    const [attribute] = available.splice(Math.floor(draw() * available.length), 1);
    roll.attributes[attribute] = 1 + Math.floor(draw() * 5);
  }
  if (tier.rarity === "legendary") roll.effect = profile.effect;
  return roll;
}
