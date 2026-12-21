import type { Gear } from "./game-core/backpack";
import { flameConfig } from "./game-core/flames";
import { flamethrower, grenadeLauncher, shotgun } from "./game-core/projectiles";
import { effectiveStats } from "./game-core/equipment-stats";

export function characterSummary(equipped: Map<number, Gear>) {
  const s = effectiveStats(equipped, -1);
  return `Max health ${s.maxHealth} · Armor ${s.armor} · Max Energy ${s.maxEnergy} · Regen ${s.energyRegen}/s`;
}

export function weaponSummary(equipped: Map<number, Gear>, item: Gear) {
  const slot = ["rifle", "shotgun", "grenadeLauncher", "flamethrower"].includes(item.definition) ? 0
    : item.definition === "pistol" ? 2 : item.definition === "blade" ? 3 : -1;
  if (slot < 0) return "";
  const preview = new Map(equipped);
  preview.set(slot, item);
  const { ranged, blade } = effectiveStats(preview, slot);
  const stats = slot === 3 ? blade : ranged;
  const timing = slot === 3
    ? `Reach ${blade.range.toFixed(2)} · Swing ${(blade.windupSeconds + blade.recoverySeconds).toFixed(2)}s`
    : `Reload ${ranged.reloadSeconds.toFixed(2)}s`;
  const spread = item.definition === "shotgun" ? `<br>${shotgun.magazineCapacity} shells · ${shotgun.spread.degrees}° cone · Full damage to ${shotgun.spread.fullRange} units` : "";
  const fire = item.definition === "flamethrower"
    ? `<br>${flamethrower.magazineCapacity} fuel · ${flameConfig.range} units · ${flameConfig.degrees}° cone<br>Burn ${flameConfig.duration}s · Up to ${flameConfig.maxStacks} stacks` : "";
  const blast = item.definition === "grenadeLauncher"
    ? `<br>${grenadeLauncher.magazineCapacity} rounds · Radius ${grenadeLauncher.explosion.radius} · ${grenadeLauncher.explosion.edgeFraction * 100}% at edge · Knockback` : "";
  return `<p>When active · Damage ${stats.damage} · Critical ${stats.criticalChance}%<br>${timing}${spread}${blast}${fire}</p>`;
}
