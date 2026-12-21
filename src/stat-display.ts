import type { Gear } from "./game-core/backpack";
import { shotgun } from "./game-core/projectiles";
import { effectiveStats } from "./game-core/equipment-stats";

export function characterSummary(equipped: Map<number, Gear>) {
  const s = effectiveStats(equipped, -1);
  return `Max health ${s.maxHealth} · Armor ${s.armor} · Max Energy ${s.maxEnergy} · Regen ${s.energyRegen}/s`;
}

export function weaponSummary(equipped: Map<number, Gear>, item: Gear) {
  const slot = item.definition === "shotgun" ? 0 : ["rifle", "rifle", "pistol", "blade"].indexOf(item.definition);
  if (slot < 0) return "";
  const preview = new Map(equipped);
  preview.set(slot, item);
  const { ranged, blade } = effectiveStats(preview, slot);
  const stats = slot === 3 ? blade : ranged;
  const timing = slot === 3
    ? `Reach ${blade.range.toFixed(2)} · Swing ${(blade.windupSeconds + blade.recoverySeconds).toFixed(2)}s`
    : `Reload ${ranged.reloadSeconds.toFixed(2)}s`;
  const spread = item.definition === "shotgun" ? `<br>${shotgun.magazineCapacity} shells · ${shotgun.spread.degrees}° cone · Full damage to ${shotgun.spread.fullRange} units` : "";
  return `<p>When active · Damage ${stats.damage} · Critical ${stats.criticalChance}%<br>${timing}${spread}</p>`;
}
