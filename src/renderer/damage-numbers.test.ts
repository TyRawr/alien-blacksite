import { Matrix } from "@babylonjs/core/Maths/math.vector";
import { expect, test, vi } from "vitest";
import { createEnemies } from "../game-core/enemies";
import { createDamageNumbers } from "./damage-numbers";

test("damage follows enemies, stacks critical hits and clears after death", ({ onTestFinished }) => {
  vi.stubGlobal("document", { createElement: () => ({ style: {}, remove: vi.fn() }) });
  onTestFinished(() => { vi.unstubAllGlobals(); });
  const append = vi.fn();
  const numbers = createDamageNumbers({ append } as unknown as HTMLElement);
  const [enemy] = createEnemies([{ x: 0, z: 0 }]).active;
  const matrix = Matrix.Scaling(1, .5, 1);
  numbers.update([{ enemy, amount: 20, critical: false }, { enemy, amount: 40, critical: true }], 0, 1, matrix);
  const [[normal], [critical]] = append.mock.calls;
  expect(normal.textContent).toBe("20");
  expect(normal.className).toBeUndefined();
  expect(critical).toMatchObject({ textContent: "40", className: "critical" });
  expect(normal.style.transform).not.toEqual(critical.style.transform);
  expect(normal.style.left).toBe("50%");
  expect(parseFloat(normal.style.top)).toBeCloseTo(20);
  enemy.position.x = .5;
  numbers.update([], .1, .5, matrix);
  expect(normal.style.left).toBe("62.5%");
  enemy.state = "Dead";
  numbers.update([], .61, 1, matrix);
  expect(normal.remove).toHaveBeenCalledOnce();
  expect(critical.remove).toHaveBeenCalledOnce();
});
