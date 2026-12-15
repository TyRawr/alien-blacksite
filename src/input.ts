import type { Movement } from "./game-core/player";

export function bindMovement(target: Window, onShift?: (held: boolean) => void, onExtract?: () => void) {
  const held = new Set<string>();
  let reload = false;
  let shiftHeld = false;
  const input: Movement = { right: 0, up: 0 };
  function update() {
    input.right = Number(held.has("KeyD")) - Number(held.has("KeyA"));
    input.up = Number(held.has("KeyW")) - Number(held.has("KeyS"));
    const nextShift = held.has("ShiftLeft") || held.has("ShiftRight");
    if (nextShift !== shiftHeld) {
      shiftHeld = nextShift;
      onShift?.(shiftHeld);
    }
  }
  target.addEventListener("keydown", event => {
    if (event.repeat) return;
    if (event.code === "KeyE" && !event.ctrlKey && !event.metaKey && !event.altKey) onExtract?.();
    if (event.code === "KeyR" && !event.ctrlKey && !event.metaKey) reload = true;
    held.add(event.code);
    update();
  });
  target.addEventListener("keyup", event => {
    held.delete(event.code);
    update();
  });
  function clear() {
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
  return { input, clear, consumeReload };
}

export function bindPointer(canvas: HTMLCanvasElement) {
  let pointer: { clientX: number; clientY: number } | undefined;
  let awaitMotion = false;
  function track({ clientX, clientY }: PointerEvent) {
    awaitMotion = false;
    pointer = { clientX, clientY };
  }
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
    consumeFire() {
      // Keep clicks shorter than a simulation tick.
      const fire = held || pressed;
      pressed = false;
      return fire;
    },
  };
}
