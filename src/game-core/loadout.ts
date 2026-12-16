import { starterBackpack } from "./backpack";
import { assaultRifle, sidearm, type createProjectiles } from "./projectiles";
import { ticksPerSecond } from "./time";

export type Selection = number | "previous" | "next" | "back";
export const switchTicks = Math.round(0.2 * ticksPerSecond);

export function initialLoadout(bag = starterBackpack(), selected = [0, 1, 2, 3].find(i => bag.equipped.has(i)) ?? -1) {
  return { bag, selected, previous: -1, magazines: new Map<string, number>() };
}

export function createLoadout(shots: ReturnType<typeof createProjectiles>, saved = initialLoadout(),
  refresh: (selected: number) => void = () => {}) {
  const { bag, magazines } = saved;
  let { selected, previous } = saved;
  let activeId: string | undefined;
  let delay = 0;
  const equipped = (index: number) => index >= 0 && index < 4 ? bag.equipped.get(index) : undefined;
  function saveMagazine() {
    if (activeId && selected !== 3) magazines.set(activeId, shots.ammo.magazine);
  }
  function activate(index: number, initial = false) {
    const item = equipped(index);
    if (!initial) {
      saveMagazine();
      if (selected !== index && equipped(selected)) previous = selected;
      delay = switchTicks;
    }
    selected = index;
    activeId = item?.instanceId;
    shots.cancelReload();
    if (item && index !== 3) {
      const weapon = index === 2 ? sidearm : assaultRifle;
      shots.equip(weapon, magazines.get(item.instanceId) ?? weapon.magazineCapacity);
    }
    refresh(selected);
  }
  activate(selected, true);

  function reconcile() {
    const index = equipped(selected) ? selected : [0, 1, 2, 3].find(i => equipped(i)) ?? -1;
    if (index !== selected || equipped(index)?.instanceId !== activeId) activate(index);
    else refresh(index);
  }

  function tick(request?: Selection) {
    if (delay) {
      delay--;
      return;
    }
    if (request === undefined) return;
    let target = request === "previous" ? previous : request;
    if (target === "next" || target === "back") {
      const direction = target === "next" ? 1 : -1;
      for (let step = 1; step < 4; step++) {
        const index = (selected + direction * step + 4) % 4;
        if (equipped(index)) { target = index; break; }
      }
    }
    if (typeof target === "number" && equipped(target) && target !== selected) activate(target);
  }

  return {
    bag, tick, reconcile,
    get selected() { return selected; },
    get switching() { return delay > 0; },
    get ranged() { return selected >= 0 && selected < 3; },
    snapshot() {
      saveMagazine();
      return { bag, selected, previous, magazines: new Map(magazines) };
    },
  };
}
