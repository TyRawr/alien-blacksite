import { expect, test } from "vitest";
import { bindMovement, bindPointer } from "./input";

test("WASD handles opposing keys, release and focus loss", () => {
  const target = new EventTarget();
  const { input } = bindMovement(target as Window);
  function key(code: string, type = "keydown", repeat = false) {
    target.dispatchEvent(Object.assign(new Event(type), { code, repeat }));
  }
  key("KeyW");
  key("KeyA");
  expect(input).toEqual({ right: -1, up: 1 });
  key("KeyS");
  key("KeyD");
  expect(input).toEqual({ right: 0, up: 0 });
  key("KeyW", "keyup");
  key("KeyA", "keyup");
  expect(input).toEqual({ right: 1, up: -1 });
  target.dispatchEvent(new Event("blur"));
  key("KeyD", "keydown", true);
  expect(input).toEqual({ right: 0, up: 0 });
  key("KeyD");
  expect(input.right).toBe(1);
});

test("pointer tracking clears on exit, cancellation and blur", () => {
  const window = new EventTarget();
  const canvas = Object.assign(new EventTarget(), { ownerDocument: { defaultView: window } });
  const { read } = bindPointer(canvas as HTMLCanvasElement);
  for (const event of ["pointerleave", "pointercancel", "blur"]) {
    canvas.dispatchEvent(Object.assign(new Event("pointermove"), { clientX: 10, clientY: 20 }));
    expect(read()).toEqual({ clientX: 10, clientY: 20 });
    (event === "blur" ? window : canvas).dispatchEvent(new Event(event));
    expect(read()).toBeUndefined();
  }
});

test("primary clicks survive between ticks, release stops repeats and blur cancels fire", () => {
  const window = new EventTarget();
  const canvas = Object.assign(new EventTarget(), { ownerDocument: { defaultView: window } });
  const { consumeFire } = bindPointer(canvas as HTMLCanvasElement);
  function send(type: string, button = 0) {
    canvas.dispatchEvent(Object.assign(new Event(type), { button, clientX: 8, clientY: 5 }));
  }
  send("pointerdown", 2);
  expect(consumeFire()).toBe(false);
  send("pointerdown");
  send("pointerup");
  expect(consumeFire()).toBe(true);
  expect(consumeFire()).toBe(false);
  send("pointerdown");
  expect(consumeFire()).toBe(true);
  expect(consumeFire()).toBe(true);
  send("pointerup");
  expect(consumeFire()).toBe(false);
  send("pointerdown");
  expect(consumeFire()).toBe(true);
  canvas.dispatchEvent(Object.assign(new Event("pointermove"), { buttons: 2 }));
  expect(consumeFire()).toBe(false);
  send("pointerdown");
  window.dispatchEvent(new Event("blur"));
  expect(consumeFire()).toBe(false);
  send("pointerdown");
  send("pointerleave");
  expect(consumeFire()).toBe(false);
});

test("R queues one reload until consumed and clears on blur or reset", () => {
  const target = new EventTarget();
  const { consumeReload, clear } = bindMovement(target as Window);
  const press = (repeat = false) =>
    target.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyR", repeat }));
  press();
  expect(consumeReload()).toBe(true);
  press(true);
  expect(consumeReload()).toBe(false);
  press();
  target.dispatchEvent(new Event("blur"));
  expect(consumeReload()).toBe(false);
  press();
  clear();
  expect(consumeReload()).toBe(false);
});

test("both Shift keys share one hold and quick new presses survive between frames", () => {
  const target = new EventTarget();
  const transitions: boolean[] = [];
  bindMovement(target as Window, held => transitions.push(held));
  function key(type: string, code: string, repeat = false) {
    target.dispatchEvent(Object.assign(new Event(type), { code, repeat }));
  }
  key("keydown", "ShiftRight");
  key("keydown", "ShiftRight", true);
  key("keydown", "ShiftLeft");
  key("keyup", "ShiftRight");
  expect(transitions).toEqual([true]);
  key("keyup", "ShiftLeft");
  key("keydown", "ShiftLeft");
  target.dispatchEvent(new Event("blur"));
  expect(transitions).toEqual([true, false, true, false]);
});

test("Space taps survive between ticks, ignore repeats and clear on blur", () => {
  const target = new EventTarget();
  const { consumeJump } = bindMovement(target as Window);
  const press = (repeat = false) =>
    target.dispatchEvent(Object.assign(new Event("keydown"), { code: "Space", repeat }));
  press();
  target.dispatchEvent(Object.assign(new Event("keyup"), { code: "Space" }));
  expect(consumeJump()).toBe(true);
  expect(consumeJump()).toBe(false);
  press(true);
  expect(consumeJump()).toBe(false);
  press();
  target.dispatchEvent(new Event("blur"));
  expect(consumeJump()).toBe(false);
});

test("F consumes one fresh press and clears queued melee on blur", () => {
  const target = new EventTarget();
  const { consumeMelee } = bindMovement(target as Window);
  const press = (repeat = false) => target.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyF", repeat }));
  press();
  expect(consumeMelee()).toBe(true);
  press(true);
  expect(consumeMelee()).toBe(false);
  press();
  target.dispatchEvent(new Event("blur"));
  expect(consumeMelee()).toBe(false);
});

test("loadout keys and wheel are consumed once and cleared on pause", () => {
  const target = new EventTarget();
  const canvas = Object.assign(new EventTarget(), { ownerDocument: { defaultView: target } });
  const keys = bindMovement(target as Window);
  const pointer = bindPointer(canvas as unknown as HTMLCanvasElement);
  const key = (code: string, repeat = false) =>
    target.dispatchEvent(Object.assign(new Event("keydown"), { code, repeat }));
  const wheel = (deltaY: number) => canvas.dispatchEvent(Object.assign(new Event("wheel"), { deltaY }));
  for (let i = 1; i <= 4; i++) {
    key("Digit" + i);
    expect(keys.consumeSelection()).toBe(i - 1);
    expect(keys.consumeSelection()).toBeUndefined();
  }
  key("KeyQ");
  expect(keys.consumeSelection()).toBe("previous");
  key("KeyQ", true);
  expect(keys.consumeSelection()).toBeUndefined();
  wheel(-1);
  expect(pointer.consumeCycle()).toBe("back");
  wheel(1);
  expect(pointer.consumeCycle()).toBe("next");
  wheel(1);
  key("Digit3");
  keys.clear();
  pointer.reset();
  expect(keys.consumeSelection()).toBeUndefined();
  expect(pointer.consumeCycle()).toBeUndefined();
});

test("Alt highlights loot while E begins and ends one interaction", () => {
  const target = new EventTarget();
  let presses = 0, releases = 0;
  const controls = bindMovement(target as Window, undefined, () => presses++, undefined, () => releases++);
  function send(code: string, type = "keydown", repeat = false) {
    target.dispatchEvent(Object.assign(new Event(type), { code, repeat, altKey: true }));
  }
  send("AltLeft");
  expect(controls.highlighting).toBe(true);
  send("KeyE");
  send("KeyE", "keydown", true);
  send("KeyE", "keyup");
  expect([presses, releases]).toEqual([1, 1]);
  controls.clear();
  expect(controls.highlighting).toBe(false);
});

test("arrows share movement with WASD without stacking or releasing another held key", () => {
  const target = new EventTarget();
  const dash: boolean[] = [];
  const { input } = bindMovement(target as Window, held => dash.push(held));
  function key(code: string, type = "keydown", repeat = false) {
    const event = Object.assign(new Event(type, { cancelable: true }), { code, repeat });
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  key("ShiftLeft");
  expect(key("ArrowUp")).toBe(true);
  expect(key("ArrowUp", "keydown", true)).toBe(true);
  key("KeyW");
  key("ArrowLeft");
  expect(input).toEqual({ right: -1, up: 1 });
  key("KeyW", "keyup");
  expect(input.up).toBe(1);
  key("KeyD");
  key("ArrowDown");
  expect(input).toEqual({ right: 0, up: 0 });
  key("ArrowRight");
  key("ArrowLeft", "keyup");
  key("ArrowUp", "keyup");
  expect(input).toEqual({ right: 1, up: -1 });
  target.dispatchEvent(new Event("blur"));
  expect(input).toEqual({ right: 0, up: 0 });
  expect(dash).toEqual([true, false]);
});
