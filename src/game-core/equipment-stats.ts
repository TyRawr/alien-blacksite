import type { Gear } from "./backpack";
import { sprintConfig } from "./energy";
import { melee } from "./melee";
import { baseHealth } from "./player";
import { assaultRifle, sidearm } from "./projectiles";

const base: Record<string, Record<string, number>> = {
  helmet: { armor: 1 }, vest: { armor: 2 }, boots: { maxHealth: 5 },
  energyCore: { maxEnergy: 10 }, relay: { energyRegen: 1 },
  optic: { criticalChance: 2 }, phaseChip: { reloadSpeed: 5 },
};

export function bonuses(item?: Gear) {
  const total: Record<string, number> = {};
  function add(gear: Gear) {
    for (const values of [base[gear.definition], gear.attributes]) {
      for (const [key, value] of Object.entries(values ?? {}))
        total[key] = (total[key] ?? 0) + value;
    }
  }
  if (item) {
    add(item);
    for (const mod of Object.values(item.attachments ?? {})) if (mod) add(mod);
  }
  return total;
}

export function effectiveStats(equipped: ReadonlyMap<number, Gear>, selected: number) {
  let maxHealth = baseHealth, maxEnergy = sprintConfig.maximum;
  let energyRegen = sprintConfig.regenPerSecond, armor = 0, criticalChance = 0;
  for (const [slot, item] of equipped) {
    if (slot < 4) continue;
    const b = bonuses(item);
    maxHealth += b.maxHealth ?? 0;
    maxEnergy += b.maxEnergy ?? 0;
    energyRegen += b.energyRegen ?? 0;
    armor += b.armor ?? 0;
    criticalChance += b.criticalChance ?? 0;
  }
  const weapon = selected === 2 ? sidearm : assaultRifle;
  const gun = bonuses(selected >= 0 && selected < 3 ? equipped.get(selected) : undefined);
  const blade = bonuses(equipped.get(3));
  const speed = 1 + (blade.attackSpeed ?? 0) / 100;
  return {
    maxHealth, maxEnergy, energyRegen, armor,
    ranged: {
      damage: weapon.damage + (gun.damage ?? 0),
      reloadSeconds: weapon.reloadSeconds / (1 + (gun.reloadSpeed ?? 0) / 100),
      criticalChance: criticalChance + (gun.criticalChance ?? 0),
    },
    blade: {
      damage: melee.damage + (blade.damage ?? 0),
      range: melee.range * (1 + (blade.reach ?? 0) / 100),
      windupSeconds: melee.windupSeconds / speed,
      recoverySeconds: melee.recoverySeconds / speed,
      criticalChance: criticalChance + (blade.criticalChance ?? 0),
    },
  };
}
