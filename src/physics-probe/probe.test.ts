import { expect, test, vi } from "vitest";
import RAPIER from "@dimforge/rapier3d-compat";
import { checks, runProbe } from "./probe";

test.each([30, 60, 120] as const)("Rapier flat-ground replay at %i fps", async fps => {
  const trial = await runProbe(fps);
  expect(trial.offset).toBeCloseTo(0.01);
  for (const [name, passed] of Object.entries(checks(trial))) {
    expect(passed, name).toBe(true);
  }
});

test("rebuilding the world releases each trial and reproduces contacts across frame rates", async () => {
  const free = vi.spyOn(RAPIER.World.prototype, "free");
  try {
    const baseline = await runProbe(60);
    for (const fps of [120, 30, 60, 30, 120] as const) {
      expect(await runProbe(fps)).toEqual({ ...baseline, fps });
    }
    expect(free).toHaveBeenCalledTimes(6);
  } finally {
    free.mockRestore();
  }
});
