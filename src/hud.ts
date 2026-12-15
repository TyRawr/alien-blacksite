import type { createEncounter } from "./game-core/encounter";

type HudState = Pick<ReturnType<typeof createEncounter>, "transition" | "extraction" | "currentRoom" | "waveStatus" | "pickupFeedback" | "player" | "energy" | "ammo" | "weapon">;

export function createHud(root: Document, finalRotation = 0) {
  const padSide = ["east", "north", "west", "south"][finalRotation / 90];
  const panel = root.querySelector<HTMLElement>("#hud")!;
  const output = (id: string) => root.querySelector<HTMLOutputElement>(id)!;
  const waves = output("#waves");
  const pickup = output("#pickup");
  const room = output("#room");
  const extraction = output("#extraction");
  const health = output("#health");
  const energy = output("#energy");
  const ability = output("#ability");
  const magazine = output("#magazine");
  const reserve = output("#reserve");
  const status = output("#ammo-status");
  const weaponName = root.querySelector<HTMLElement>("#weapon")!;
  const healthBar = root.querySelector<HTMLProgressElement>("#health-bar")!;
  const energyBar = root.querySelector<HTMLProgressElement>("#energy-bar")!;
  const reloadBar = root.querySelector<HTMLProgressElement>("#reload-bar")!;

  function show(element: HTMLOutputElement, text: string) {
    if (element.value !== text) element.value = text;
  }

  function fill(bar: HTMLProgressElement, percent: number) {
    if (!bar.hasAttribute("value") || bar.value !== percent) bar.value = percent;
  }

  return (state: HudState) => {
    const { player, ammo, weapon } = state;
    const { active, current, exhausted, maximum, minimum } = state.energy;
    const units = Math.floor(current + 1e-10);
    const { instanceId, id, mandatoryEncounter } = state.currentRoom;
    const name = state.currentRoom.transition ? "Lift" : id;
    show(room, mandatoryEncounter === undefined ? instanceId : `${instanceId} · ${name}`);
    const pad = state.extraction;
    const lift = state.transition;
    show(extraction, lift ? (!lift.unlocked ? "Lift locked" : lift.inRange ? "Press E for next floor" : "Lift ready · Blue ring")
      : !pad ? "" : !pad.unlocked ? "Extraction locked"
      : pad.inRange ? "Press E to extract" : `Extraction ready · Final ${padSide}`);
    const wave = state.waveStatus;
    const gain = state.pickupFeedback;
    show(pickup, gain ? `+${Number(gain.amount.toFixed(1)) || "<0.1"} ${gain.type}` : "");
    const label = wave ? `Wave ${wave.wave}/${wave.total}` : "";
    show(waves, wave?.phase === "Active" ? `${label} · ${wave.remaining} left`
      : wave?.phase === "BetweenWaves" ? `${label} · 0 left · Next in ${Math.ceil(wave.timer)}s`
      : wave?.phase === "Cleared" && wave.timer > 1e-10 ? "Room cleared" : "");
    show(health, `${player.health} / ${player.maxHealth}`);
    fill(healthBar, 100 * player.health / player.maxHealth);
    show(energy, `${units} / ${maximum}`);
    fill(energyBar, Math.round(100 * current / maximum));
    show(ability, active ? "Sprinting" : exhausted ? "Release Shift"
      : current + 1e-10 < minimum ? "Charging" : "Ready");
    if (panel.hasAttribute("data-active") !== active) panel.toggleAttribute("data-active", active);

    if (weaponName.textContent !== weapon.name) weaponName.textContent = weapon.name;
    show(magazine, String(ammo.magazine));
    show(reserve, String(ammo.reserve));
    const remaining = ammo.reloadRemaining;
    const reloading = remaining > 0;
    if (reloadBar.hidden === reloading) reloadBar.hidden = !reloading;
    if (reloading) {
      fill(reloadBar, Math.floor(100 * (1 - remaining / weapon.reloadSeconds) + 1e-10));
      show(status, `Reloading ${(Math.ceil(remaining * 10 - 1e-10) / 10).toFixed(1)}s`);
    } else {
      show(status, ammo.magazine ? "" : ammo.reserve ? "Magazine empty · R" : "Out of ammo");
    }
  };
}
