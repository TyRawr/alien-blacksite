import reticle from "./alien-extract/reticle.svg?raw";
import type { combatAudio } from "./combat-audio";

export const defaults = {
  master: 100, muted: false, effects: 100, menu: 100, menuMusic: 35, music: 35, ambience: 100,
  zoom: 1.1, follow: 10, scale: 1, size: 29, hints: true, reduced: false, enemyShadows: true,
};
type Settings = typeof defaults;

export function cursor(size: number) {
  const svg = reticle.replace('width="29" height="29"', `width="${size}" height="${size}"`);
  const center = Math.floor(size / 2);
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${center} ${center}, crosshair`;
}

export function bindSettings(state: Settings, audio: ReturnType<typeof combatAudio>, project: () => void) {
  const dialog = document.querySelector<HTMLDialogElement>("#settings")!;
  const volume = (key: keyof Settings, title: string) =>
    `<label>${title}<input type="range" name="${key}"><output></output></label>`;
  dialog.innerHTML = `
    <header><h2 id="settings-title">Settings</h2><button class="preview">Hold to preview</button><button autofocus>Done · Esc</button></header>
    <fieldset><legend>Audio</legend>
      ${volume("master", "Master")}
      <label>Mute all<input name="muted" type="checkbox"></label>
      ${volume("effects", "Gameplay & VFX")}
      <small>Weapons, enemies and visual effects</small>
      ${volume("menu", "Menu sounds")}
      ${volume("menuMusic", "Menu music")}
      ${volume("music", "Raid music")}
      ${volume("ambience", "Ambience")}
      <small>Ambience has no track yet.</small>
    </fieldset>
    <fieldset><legend>Camera</legend>
      <label>Zoom<select name="zoom"><option value="0.85">Wide</option><option value="${defaults.zoom}">Standard</option><option value="1.2">Close</option></select></label>
      <label>Follow smoothing<select name="follow"><option value="20">Low</option><option value="10">Standard</option><option value="5">High</option></select></label>
    </fieldset>
    <fieldset><legend>Interface & effects</legend>
      <label>HUD scale<select name="scale"><option value="0.85">85%</option><option value="1">100%</option><option value="1.15">115%</option></select></label>
      <label>Crosshair size<select name="size"><option value="21">Small</option><option value="29">Standard</option><option value="39">Large</option></select><img alt=""></label>
      <label>Control hints<input name="hints" type="checkbox"></label>
      <label>Enemy flashlight shadows<input name="enemyShadows" type="checkbox"></label>
      <label>Reduce screen flashes<input name="reduced" type="checkbox"></label>
    </fieldset>
    <footer><button>Reset defaults</button><small>Applies now · This session</small></footer>`;

  function refresh() {
    for (const field of dialog.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[name]")) {
      const value = state[field.name as keyof Settings];
      if (typeof value === "boolean") (field as HTMLInputElement).checked = value;
      else field.value = String(value);
      if (field.type === "range") field.nextElementSibling!.textContent = value + "%";
    }
    const hud = document.querySelector<HTMLElement>("#hud")!;
    hud.style.zoom = String(state.scale);
    hud.toggleAttribute("data-no-hints", !state.hints);
    hud.toggleAttribute("data-reduced", state.reduced);
    document.documentElement.style.setProperty("--reticle", cursor(state.size));
    const preview = dialog.querySelector("img")!;
    preview.src = "data:image/svg+xml," + encodeURIComponent(reticle);
    preview.width = state.size;
    audio.mix(state);
    project();
  }
  document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest("dialog button")) return;
    audio.unlock();
    if (event.target.closest("[data-settings]")) {
      refresh();
      dialog.showModal();
    }
    audio.menuClick();
  });
  dialog.addEventListener("keydown", event => event.stopPropagation());
  dialog.addEventListener("input", event => {
    const field = event.target as HTMLInputElement;
    Object.assign(state, { [field.name]: field.type === "checkbox" ? field.checked : Number(field.value) });
    refresh();
  });
  dialog.addEventListener("change", event => {
    if ((event.target as HTMLInputElement).name === "effects") audio.laser("pistol");
    else if (["master", "menu", "muted"].includes((event.target as HTMLInputElement).name)) audio.menuClick();
  });
  dialog.querySelector("[autofocus]")!.addEventListener("click", () => dialog.close());
  dialog.querySelector("footer button")!.addEventListener("click", () => {
    Object.assign(state, defaults);
    refresh();
  });
}
