import type { Selection } from "./game-core/loadout";
import type { Movement } from "./game-core/player";

export function bindMovement(target: Window, onShift?: (held: boolean) => void, onInteract?: () => void,
  menuKey?: (event: KeyboardEvent) => boolean, releaseInteract?: () => void) {
  const held = new Set<string>();
  let selection: Selection | undefined;
  let melee = false;
  let jump = false;
  let reload = false;
  let shiftHeld = false;
  const input: Movement = { right: 0, up: 0 };
  function update() {
    input.right = Number(held.has("KeyD") || held.has("ArrowRight"))
      - Number(held.has("KeyA") || held.has("ArrowLeft"));
    input.up = Number(held.has("KeyW") || held.has("ArrowUp"))
      - Number(held.has("KeyS") || held.has("ArrowDown"));
    const nextShift = held.has("ShiftLeft") || held.has("ShiftRight");
    if (nextShift !== shiftHeld) {
      shiftHeld = nextShift;
      onShift?.(shiftHeld);
    }
  }
  target.addEventListener("keydown", event => {
    if (menuKey?.(event)) return;
    if (event.code.startsWith("Arrow")) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
    }
    if (event.code === "Space" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (!event.repeat) jump = true;
    }
    if (event.code === "AltLeft" || event.code === "AltRight") event.preventDefault();
    if (event.repeat) return;
    if (!event.ctrlKey && !event.metaKey && !event.altKey) {
      if (/^Digit[1-4]$/.test(event.code)) selection = Number(event.code.slice(-1)) - 1;
      if (event.code === "KeyQ") selection = "previous";
    }
    if (event.code === "KeyF" && !event.ctrlKey && !event.metaKey && !event.altKey) melee = true;
    if (event.code === "KeyE" && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      onInteract?.();
    }
    if (event.code === "KeyR" && !event.ctrlKey && !event.metaKey) reload = true;
    held.add(event.code);
    update();
  });
  target.addEventListener("keyup", event => {
    if (event.code === "KeyE") releaseInteract?.();
    held.delete(event.code);
    update();
  });
  function clear() {
    selection = undefined;
    melee = false;
    jump = false;
    reload = false;
    held.clear();
    update();
  }
  target.addEventListener("blur", clear);
  function consumeReload() {
    const requested = reload;
    reload = false;
    return requested;
  }
  function consumeJump() {
    const requested = jump;
    jump = false;
    return requested;
  }
  function consumeMelee() {
    const requested = melee;
    melee = false;
    return requested;
  }
  function consumeSelection() {
    const next = selection;
    selection = undefined;
    return next;
  }
  return { input, clear, get highlighting() { return held.has("AltLeft") || held.has("AltRight"); }, consumeSelection, consumeMelee, consumeReload, consumeJump };
}

export function bindPointer(canvas: HTMLCanvasElement) {
  let pointer: { clientX: number; clientY: number } | undefined;
  let awaitMotion = false;
  function track({ clientX, clientY }: PointerEvent) {
    awaitMotion = false;
    pointer = { clientX, clientY };
  }
  let cycle: Selection | undefined;
  canvas.addEventListener("wheel", event => {
    if (!event.deltaY || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    cycle = event.deltaY > 0 ? "next" : "back";
  }, { passive: false });
  let held = false;
  let pressed = false;
  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    track(event);
    held = pressed = true;
  });
  canvas.addEventListener("pointerup", event => {
    if (event.button === 0) held = false;
  });
  function clear() {
    cycle = undefined;
    held = pressed = false;
    pointer = undefined;
  }
  canvas.addEventListener("pointerenter", event => {
    if (!awaitMotion) track(event);
  });
  canvas.addEventListener("pointermove", event => {
    track(event);
    // Releasing left while another button is down may only emit pointermove.
    if ((event.buttons & 1) === 0) held = false;
  });
  canvas.addEventListener("pointerleave", clear);
  canvas.addEventListener("pointercancel", clear);
  canvas.ownerDocument.defaultView?.addEventListener("blur", clear);
  return {
    reset() {
      clear();
      // Closing the dialog can send pointerenter without actual movement.
      awaitMotion = true;
    },
    read: () => pointer,
    consumeCycle() {
      const next = cycle;
      cycle = undefined;
      return next;
    },
    consumeFire() {
      // Keep clicks shorter than a simulation tick.
      const fire = held || pressed;
      pressed = false;
      return fire;
    },
  };
}
