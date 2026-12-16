export const sprintConfig = {
  maximum: 100, minimum: 10, multiplier: 1.6,
  drainPerSecond: 20, regenPerSecond: 15, regenDelay: 1.5,
};

export function createSprint(config = sprintConfig) {
  const energy = {
    regenPerSecond: config.regenPerSecond, current: config.maximum, maximum: config.maximum, minimum: config.minimum,
    active: false, held: false, exhausted: false, delay: 0,
  };

  function stop() {
    if (energy.active) energy.delay = config.regenDelay;
    energy.active = false;
  }

  function setHeld(held: boolean) {
    energy.held = held;
    if (!held) {
      stop();
      energy.exhausted = false;
    }
  }

  function requested() {
    return energy.held && !energy.exhausted &&
      (energy.active || energy.current + 1e-10 >= config.minimum);
  }

  // Resolve movement first so a blocked tick costs nothing.
  function step(seconds: number, moved: boolean) {
    if (moved && requested()) {
      energy.active = true;
      energy.current -= config.drainPerSecond * seconds;
      if (energy.current <= 1e-10) {
        energy.current = 0;
        energy.exhausted = true;
        stop();
      }
      return true;
    }
    stop();
    const waiting = Math.min(seconds, energy.delay);
    energy.delay -= waiting;
    energy.current = Math.min(energy.maximum,
      energy.current + (seconds - waiting) * energy.regenPerSecond);
    return false;
  }

  function spendTraversal(cost: number) {
    if (energy.current + 1e-10 < cost) return false;
    if (cost > 0) {
      energy.current = Math.max(0, energy.current - cost);
      energy.delay = config.regenDelay;
      if (energy.active && energy.current <= 1e-10) {
        energy.exhausted = true;
        stop();
      }
    }
    return true;
  }

  return { spendTraversal, energy, setHeld, step, get multiplier() { return requested() ? config.multiplier : 1; } };
}
