import { expect, test, vi } from "vitest";
import { bindSettings, cursor, defaults } from "./settings";
import type { combatAudio } from "./combat-audio";

test.each([21, 29, 39])("the %i px cursor stays centered", size => {
  const center = Math.floor(size / 2);
  expect(decodeURIComponent(cursor(size))).toContain(`width="${size}" height="${size}"`);
  expect(cursor(size)).toContain(`) ${center} ${center}, crosshair`);
});

test("preview changes immediately, intercept gameplay keys and reset all settings", () => {
  const reset = new EventTarget();
  const field = { name: "music", type: "range", value: "45", nextElementSibling: { textContent: "" } };
  const hud = { style: { zoom: "" }, toggleAttribute: vi.fn() };
  const dialog = Object.assign(new EventTarget(), {
    querySelector: (selector: string) => selector === "footer button" ? reset : new EventTarget(),
    querySelectorAll: () => [field],
  });
  vi.stubGlobal("document", Object.assign(new EventTarget(), {
    querySelector: (selector: string) => selector === "#hud" ? hud : dialog,
    documentElement: { style: { setProperty: vi.fn() } },
  }));
  try {
    const state = { ...defaults };
    expect(state.zoom).toBe(1.1);
    const mix = vi.fn();
    const project = vi.fn();
    bindSettings(state, { mix } as unknown as ReturnType<typeof combatAudio>, project);
    const key = new Event("keydown");
    const stop = vi.spyOn(key, "stopPropagation");
    dialog.dispatchEvent(key);
    expect(stop).toHaveBeenCalled();
    const change = () => {
      const input = new Event("input");
      Object.defineProperty(input, "target", { value: field });
      dialog.dispatchEvent(input);
    };
    change();
    expect(state.music).toBe(45);
    expect(field.nextElementSibling.textContent).toBe("45%");
    expect(mix).toHaveBeenCalledWith(state);
    Object.assign(field, { name: "menuMusic", value: "20" });
    change();
    expect(state.menuMusic).toBe(20);
    expect(state.music).toBe(45);
    Object.assign(field, { name: "scale", type: "select-one", value: "1.15" });
    change();
    expect(hud.style.zoom).toBe("1.15");
    expect(state.enemyShadows).toBe(true);
    Object.assign(field, { name: "enemyShadows", type: "checkbox", checked: false });
    change();
    expect(state.enemyShadows).toBe(false);
    reset.dispatchEvent(new Event("click"));
    expect(state).toEqual(defaults);
    expect(hud.style.zoom).toBe("1");
    expect(project).toHaveBeenCalledTimes(5);
  } finally {
    vi.unstubAllGlobals();
  }
});
