import type { Point } from "./room";
import { tickSeconds } from "./time";

export const dashConfig = {
  maximum: 100, cost: 25, distance: 3, ticks: 12,
  regenPerSecond: 15, regenDelay: 1.5,
};

export function createDash(config = dashConfig) {
  const energy = {
    regenPerSecond: config.regenPerSecond, current: config.maximum, maximum: config.maximum, cost: config.cost,
    active: false, held: false, delay: 0,
  };
  let pending = false;
  let remaining = 0;
  let delta: Point | undefined;

  function setHeld(held: boolean) {
    // Preserve a short tap between ticks, but never queue a second dash during one.
    if (held && !energy.held && !remaining) pending = true;
    energy.held = held;
  }

  function cancel() {
    pending = energy.held = energy.active = false;
    remaining = 0;
    delta = undefined;
  }

  function spend(cost: number) {
    if (energy.current + 1e-10 < cost) return false;
    energy.current = Math.max(0, energy.current - cost);
    energy.delay = config.regenDelay;
    return true;
  }

  // The first tick locks the direction. Vault paths own movement exclusively.
  function beginTick(direction?: Point) {
    if (!direction) {
      remaining = 0;
      delta = undefined;
    } else if (pending && energy.current + 1e-10 >= config.cost) {
      const scale = config.distance / config.ticks;
      delta = { x: direction.x * scale, z: direction.z * scale };
      remaining = config.ticks;
    }
    pending = false;
    return delta;
  }

  function finishTick(moved: boolean) {
    // Pay once, after the sweep confirms that the dash can actually start.
    const started = moved && remaining === config.ticks;
    if (started) spend(config.cost);
    if (remaining && moved) {
      remaining--;
    } else {
      remaining = 0;
      const waiting = Math.min(tickSeconds, energy.delay);
      energy.delay -= waiting;
      energy.current = Math.min(energy.maximum,
        energy.current + (tickSeconds - waiting) * energy.regenPerSecond);
    }
    energy.active = remaining > 0;
    if (!remaining) delta = undefined;
    return started;
  }

  return { spend, energy, setHeld, cancel, beginTick, finishTick };
}
