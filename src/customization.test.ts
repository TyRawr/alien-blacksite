import { expect, test } from "vitest";
import { beginCustomizationDrag, customization } from "./customization";
import { starterBackpack } from "./game-core/backpack";

function setup() {
  const bag = starterBackpack();
  const optic = bag.pack.slots.find(s => s.item.definition === "optic")!.item;
  if (!("instanceId" in optic)) throw new Error("Missing starter optic");
  const { instanceId } = optic;
  const targets = ["host", "chip", "optic", "backpack"].map(target => ({
    dataset: { target, drop: "" }, classList: { toggle() {} },
  }));
  let over: string;
  const root = {
    ownerDocument: {
      createElement: () => ({ style: {} }),
      elementFromPoint: () => ({ closest: () => targets.find(t => t.dataset.target === over) }),
    },
    appendChild: (el: unknown) => el,
    querySelector: () => ({ value: "" }),
    querySelectorAll: () => targets,
  } as unknown as HTMLDialogElement;
  function drop(target: string, installed = false) {
    over = target;
    for (const el of targets) el.dataset.drop = "";
    const card = {
      dataset: { source: "optic", instance: installed ? undefined : instanceId },
      setPointerCapture() {}, classList: { add() {} }, querySelector: () => ({ textContent: "Optic" }),
    };
    const start = { target: { closest: () => card }, clientX: 0, clientY: 0 } as unknown as PointerEvent;
    const drag = beginCustomizationDrag(root, bag, 0, start)!;
    return drag.finish({ clientX: 50, clientY: 0 } as PointerEvent);
  }
  return { bag, optic, drop };
}

test("Customize supports matching slots, the host image and returning to the backpack", () => {
  const { bag, optic, drop } = setup();
  expect(customization(bag, 0, "")).toContain('data-instance="' + optic.instanceId + '"');
  for (const target of ["optic", "host"]) {
    expect(drop(target)).toBe("Attachment installed");
    expect(bag.hostAt(0)?.attachments?.optic).toEqual(optic);
    expect(drop("backpack", true)).toBe("Returned to backpack");
    expect(bag.pack.slots.map(s => s.item)).toContainEqual(optic);
  }
});

test("wrong, outside, occupied and full drops do not change either container", () => {
  const { bag, optic, drop } = setup();
  const before = bag.pack.slots;
  expect(drop("chip")).toBe("Incompatible slot");
  expect(drop("outside")).toBe("Placement cancelled");
  expect(bag.pack.slots).toEqual(before);
  const installed = bag.make("optic");
  bag.equipped.get(0)!.attachments = { optic: installed };
  bag.pack.add({ definition: "scrap", quantity: 5000 });
  const full = bag.pack.slots;
  expect(drop("optic")).toMatch(/occupied/);
  expect(drop("backpack", true)).toMatch(/full/);
  expect(bag.pack.slots).toEqual(full);
  expect(full.map(s => s.item)).toContainEqual(optic);
  expect(bag.hostAt(0)?.attachments?.optic).toEqual(installed);
});
