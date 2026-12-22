import { arrivalDelay } from "./game-core/waves";
import { projectPointer } from "./renderer/aim";
import type { SpotLight } from "@babylonjs/core/Lights/spotLight";
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { expect, test, vi } from "vitest";

test.each(["?fixed=1", "?fixed=1&cheat=1", "", "?seed=11&floors=1&hitboxes=1", "?seed=3"])("the client boots and restarts with one scene and loop %s", async search => {
  vi.resetModules();
  const engine = new NullEngine();
  const loop = vi.spyOn(engine, "runRenderLoop").mockImplementation(() => {});
  const delta = vi.spyOn(engine, "getDeltaTime").mockReturnValue(1000 / 60);
  vi.doMock("@babylonjs/core/Engines/engine", () => ({
    Engine: class { constructor() { return engine; } },
  }));
  const window = Object.assign(new EventTarget(), { performance, location: { search } });
  const canvas = Object.assign(new EventTarget(), {
    style: { cursor: "" },
    toggleAttribute: vi.fn(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    ownerDocument: { defaultView: window },
  });
  const dialog = Object.assign(new EventTarget(), {
    open: false, toggleAttribute: vi.fn(),
    showModal: vi.fn(() => { dialog.open = true; }),
    close: vi.fn(() => { dialog.open = false; }),
  });
  const restart = new EventTarget();
  let active = false;
  const hud = {
    hasAttribute: () => active,
    toggleAttribute: vi.fn((_name: string, value: boolean) => { active = value; }),
  };
  const energy = { value: "" };
  const ability = { value: "" };
  const fps = { value: "" };
  vi.spyOn(engine, "getFps").mockReturnValue(93.6);
  const magazine = { value: "" };
  const reserve = { value: "" };
  const bar = () => ({ value: 0, hasAttribute: () => true });
  const room = { value: "" };
  const waves = { value: "" };
  const ammo = { value: "" };
  const health = { value: "" };
  const deploy = new EventTarget();
  const prepare = new EventTarget();
  const prepList = Object.assign(new EventTarget(), { innerHTML: "", querySelectorAll: () => [] });
  const preparation = Object.assign(new EventTarget(), {
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector: (selector: string) => selector === "main" ? prepList : {},
  });
  const trade = new EventTarget();
  const marketContent = { innerHTML: "" };
  const market = Object.assign(new EventTarget(), {
    showModal: vi.fn(),
    querySelector: (selector: string) => selector === "main" ? marketContent : {},
  });
  function checkMarket() {
    market.showModal.mockClear();
    trade.dispatchEvent(new Event("click"));
    expect(market.showModal).toHaveBeenCalledOnce();
    expect(marketContent.innerHTML).toContain("Workshop · Secured backpack");
  }
  const elements: Record<string, unknown> = {
    "#damage-numbers": { append() {} },
    "#settings": Object.assign(new EventTarget(), { querySelector: () => new EventTarget() }),
    "#preparation": preparation, "#prepare": prepare, "#deploy": deploy, "#prep-market": new EventTarget(),
    "#trade": trade, "#market": market,
    "#reward": { value: "" }, "#earnings": {},
    "#loot-action": { value: "" }, "#loot-nearby": { value: "" }, "#loadout": { value: "" }, "#seed": { value: "" }, "#pickup": { value: "" }, "#waves": waves, "#room": room, "#hud": hud, "#weapon": {}, "#magazine": magazine, "#reserve": reserve,
    "#ability": ability, "#fps": fps, "#health-bar": bar(), "#energy-bar": bar(), "#reload-bar": bar(),
    "#energy": energy, "#ammo-status": ammo, "#viewport": canvas, "#results": dialog, "#restart": restart, "#health": health,
  };
  const outcome = { textContent: "" };
  elements["#outcome"] = outcome;
  elements["#extraction"] = { value: "" };
  for (const id of ["elapsed", "roomsCleared", "enemiesDefeated", "shotsFired", "hits", "damageTaken", "dashes", "pickups"]) {
    elements["#" + id] = {};
  }
  const keys = vi.spyOn(window, "addEventListener");
  const clicks = vi.spyOn(canvas, "addEventListener");
  const track = { loop: false, paused: true, currentTime: 0, play: vi.fn(async () => { track.paused = false; }) };
  vi.stubGlobal("Audio", class { constructor() { return track; } });
  vi.stubGlobal("window", window);
  const page = Object.assign(new EventTarget(), {
    createElement: () => ({ style: {}, remove() {} }),
    hidden: false, hasFocus: () => true, querySelector: (selector: string) => elements[selector],
  });
  vi.stubGlobal("document", page);
  const audioFactory = vi.spyOn(await import("./combat-audio"), "combatAudio");
  const core = await import("./game-core/encounter");
  const original = core.createEncounter;
  const factory = vi.spyOn(core, "createEncounter").mockImplementation(
    (room, death, rest, cleared, _, carry, floor, market) => original(room, death, rest, cleared, () => 0.7, carry, floor, market),
  );
  const draw = vi.spyOn(crypto, "getRandomValues").mockImplementation(values => {
    (values as Uint32Array)[0] = 3;
    return values;
  });
  try {
    const panels = await import("./backpack-panel");
    const open = vi.fn();
    const panel = vi.spyOn(panels, "createBackpackPanel").mockImplementation(resume => ({
      open, dispose: vi.fn(),
      key(event) { if (event.code === "Tab") resume(); },
    }));
    await import("./main");
    expect(track.loop).toBe(true);
    expect(track.play).toHaveBeenCalledOnce();
    track.currentTime = 12;
    expect(draw).toHaveBeenCalledTimes(search ? 0 : 1);
    const game = factory.mock.results[0].value as ReturnType<typeof original>;
    expect("blacksiteTime" in window).toBe(false);
    const frame = loop.mock.calls[0][0];
    const scene = engine.scenes[0];
    expect(!!scene.getMeshByName("hitbox-player")).toBe(search.includes("hitboxes=1"));
    expect(preparation.open).toBe(true);
    expect(prepList.innerHTML).toContain("Stash · 30/168");
    expect(factory.mock.calls[0][7]!.preparation.stash.slots.some(s => s.item.definition === "shotgun")).toBe(true);
    expect(factory.mock.calls[0][7]!.preparation.stash.slots.some(s => s.item.definition === "grenadeLauncher")).toBe(true);
    expect(factory.mock.calls[0][7]!.preparation.stash.slots.some(s => s.item.definition === "flamethrower")).toBe(true);
    expect(game.state).toBe("Paused");
    window.dispatchEvent(new Event("focus"));
    expect(game.state).toBe("Paused");
    if (search === "?fixed=1&cheat=1") {
      const bag = factory.mock.calls[0][7]!.bag;
      expect(bag.pack.slots.reduce((cells, s) => cells + s.width * s.height, 0)).toBe(48);
      const rifles = bag.pack.slots.filter(s => s.item.definition === "rifle");
      expect(rifles).toHaveLength(2);
      expect(bag.transfer(rifles[0], 0)).toBe("");
      deploy.dispatchEvent(new Event("click"));
      expect(game.loadout.bag.equipped.get(0)).toEqual(rifles[0].item);
      expect(game.loadout.bag.pack.slots.filter(s => s.item.definition === "rifle")).toHaveLength(1);
      expect(game.loadout.bag.pack.slots.map(s => s.item.definition)).toEqual(expect.arrayContaining([
        "helmet", "vest", "boots", "optic", "phaseChip", "energyCore", "relay", "fieldKit", "scrap", "blade", "pistol",
      ]));
      track.currentTime = 25;
      restart.dispatchEvent(new Event("click"));
      expect(track.currentTime).toBe(0);
      expect(game.loadout.bag.pack.slots).toHaveLength(15);

      const whoosh = vi.spyOn(audioFactory.mock.results[0].value, "jetpack");
      const jets = scene.transformNodes.filter(node => node.name === "robot-jet");
      expect(jets).toHaveLength(2);
      frame();
      expect(fps.value).toBe("94 FPS");
      window.dispatchEvent(Object.assign(new Event("keydown"), { code: "Space" }));
      frame();
      expect(jets.every(jet => jet.isEnabled())).toBe(true);
      for (let i = 0; i < 32; i++) frame();
      expect(game.player.grounded).toBe(false);
      expect(jets.every(jet => !jet.isEnabled())).toBe(true);
      expect(whoosh).toHaveBeenCalledOnce();
      return;
    }
    if (search === "?fixed=1") {
      expect(factory.mock.calls[0][7]!.bag.pack.slots).toHaveLength(0);
      // The fixed-map combat regression exercises rifle timing and finite reserves.
      const bag = factory.mock.calls[0][7]!.bag;
      bag.equipped.set(0, bag.make("rifle"));
    }
    deploy.dispatchEvent(new Event("click"));
    expect(track.currentTime).toBe(0);
    expect(game.state).toBe("Playing");
    expect(preparation.open).toBe(false);
    if (search === "?seed=3" || !search) {
      const idle = { right: 0, up: 0 };
      const no = () => false;
      const key = (code: string, repeat = false) =>
        window.dispatchEvent(Object.assign(new Event("keydown"), { code, repeat }));
      const current = () => factory.mock.results.at(-1)!.value as typeof game;
      const others = () => factory.mock.calls.at(-1)![2]!;
      function clearRequired() {
        const run = current();
        for (const target of others().filter(r => r.mandatoryEncounter)) {
          run.player.position = { ...target.playerSpawn };
          run.advance(1 / 60, idle, no);
          for (const [i, wave] of target.encounter!.waves.entries()) {
            if (i) run.advance(target.encounter!.delay, idle, no);
            run.advance(arrivalDelay, idle, no);
            expect(run.enemies.size).toBe(wave.quantity);
            for (const enemy of run.enemies) {
              run.shots.add({ position: { ...enemy.position }, previous: { ...enemy.position },
                velocity: { x: 1, z: 0 }, height: 0.9, remaining: 1, damage: 100 });
            }
            run.advance(1 / 60, idle, no);
          }
          expect(run.waveStatus?.phase).toBe("Cleared");
        }
      }
      function collectCrate(alreadyOpened = false) {
        const run = current();
        const [crate] = run.gear.active;
        expect(crate.crate).toBe(!alreadyOpened);
        const before = run.stats.pickups;
        frame();
        if (!alreadyOpened) expect(elements["#loot-action"]).toMatchObject({ value: "E · Open supply crate" });
        for (let i = alreadyOpened ? 1 : 0; i < 2; i++) {
          key("KeyE");
          window.dispatchEvent(Object.assign(new Event("keyup"), { code: "KeyE" }));
          frame();
        }
        expect(run.gear.active.size).toBe(0);
        expect(run.stats.pickups).toBe(before + 1);
        expect(run.loadout.bag.pack.slots.map(s => s.item)).toContainEqual(crate.item);
      }
      collectCrate();
      const lift = others().find(r => r.transition)!.transition!;
      expect(scene.getMeshByName("lift-ring")).toBeTruthy();
      expect(scene.getMeshByName("extraction-ring")).toBeNull();
      game.player.position = { ...lift };
      frame();
      expect(game.transition).toEqual({ inRange: true, unlocked: false });
      key("KeyE");
      expect(factory).toHaveBeenCalledOnce();
      clearRequired();
      key("KeyE");
      expect(factory).toHaveBeenCalledOnce();
      game.player.position = { ...lift };
      frame();
      expect(elements["#extraction"]).toMatchObject({ value: "Press E for next floor" });

      const generation = await import("./expedition");
      const fail = vi.spyOn(generation, "generateFloor").mockImplementationOnce(() => { throw Error("test failure"); });
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        key("KeyE");
        expect(log).toHaveBeenCalledOnce();
        expect(current()).toBe(game);
        expect(scene.isDisposed).toBe(false);
        expect(game.transition?.unlocked).toBe(true);
      } finally {
        fail.mockRestore();
        log.mockRestore();
      }
      frame();
      game.player.health = 67;
      game.energy.current = 43;
      game.energy.delay = 1;
      game.ammo.magazine = 7;
      expect(game.loadout.selected).toBe(2);
      game.advance(1 / 60, idle, () => true);
      game.advance(1 / 60, idle, no, () => true, no, () => true);
      expect(game.ammo.reloadRemaining).toBeGreaterThan(0);
      expect(game.windingUp).toBe(true);
      expect(game.shots.size).toBe(1);
      const stats = game.stats;
      track.currentTime = 43;
      key("KeyW");
      key("ShiftLeft");
      key("Space");
      key("KeyF");
      key("KeyE");
      key("KeyE", true);
      key("KeyE");
      expect(factory).toHaveBeenCalledTimes(2);
      expect(track.currentTime).toBe(43);
      expect(scene.isDisposed).toBe(true);
      expect(engine.scenes).toHaveLength(1);
      const next = current();
      const arrival = { ...next.player.position };
      frame();
      expect(next.stats).toEqual(stats);
      expect(next.resources.pending).toEqual(game.resources.pending);
      expect(game.resources.pending.scrap).toBe(3);
      expect(next.player.health).toBe(67);
      expect(next.energy.current).toBe(43);
      expect(next.ammo).toEqual({ magazine: 6, reserve: 108, reloadRemaining: 0 });
      expect(next.enemies.size + next.shots.size + next.enemyShots.size + next.pickups.size).toBe(0);
      expect(next.transition).toBeUndefined();
      expect(next.extraction?.unlocked).toBe(false);
      expect(elements["#seed"]).toMatchObject({ value: "Seed 3 · G1 C1 · Floor 2/2" });
      frame();
      expect(next.windingUp).toBe(false);
      expect(next.energy.held).toBe(false);
      expect(next.player.position).toMatchObject(arrival);
      expect(next.player.grounded).toBe(true);
      collectCrate(true); // A second non-repeat E after the lift opened the new crate.
      expect(next.resources.pending.scrap).toBe(6);
      expect(game.resources.pending.scrap).toBe(3);
      clearRequired();
      next.player.position = { ...others().find(r => r.extraction)!.extraction! };
      frame();
      key("KeyE");
      expect(next.state).toBe("Victorious");
      expect(elements["#earnings"]).toMatchObject({ textContent: expect.stringContaining("Extraction · +50 credits") });
      expect(elements["#earnings"]).toMatchObject({ textContent: expect.stringContaining("Banked") });
      const banked = { ...next.resources.secured };
      expect(banked.credits).toBeGreaterThanOrEqual(50);
      expect(next.stats.enemiesDefeated).toBeGreaterThan(stats.enemiesDefeated);
      expect(elements["#enemiesDefeated"]).toMatchObject({ textContent: String(next.stats.enemiesDefeated) });
      prepare.dispatchEvent(new Event("click"));
      expect(preparation.open).toBe(true);
      deploy.dispatchEvent(new Event("click"));
      frame();
      expect(current().transition?.unlocked).toBe(false);
      expect(current().stats.enemiesDefeated).toBe(0);
      expect(current().resources.history).toEqual([]);
      expect(current().player.health).toBe(100);

      clearRequired();
      current().player.position = { ...lift };
      frame();
      key("KeyE");
      frame();
      expect(current().extraction).toBeDefined();
      current().player.health = 0;
      frame();
      expect(current().state).toBe("Defeated");
      expect(canvas.toggleAttribute).toHaveBeenCalledWith("data-playing", false);
      expect(elements["#earnings"]).toMatchObject({ textContent: expect.stringContaining("Forfeited") });
      expect(current().resources.secured).toEqual(banked);
      restart.dispatchEvent(new Event("click"));
      frame();
      expect(current().transition?.unlocked).toBe(false);
      expect(elements["#seed"]).toMatchObject({ value: "Seed 3 · G1 C1 · Floor 1/2" });
      expect(engine.scenes).toHaveLength(1);
      expect(loop).toHaveBeenCalledOnce();
      expect(keys.mock.calls.filter(([name]) => name === "keydown")).toHaveLength(1);
      return;
    }
    if (search === "?seed=11&floors=1&hitboxes=1") {
      const press = (code: string) => window.dispatchEvent(Object.assign(new Event("keydown"), { code }));
      const position = { ...game.player.position };
      const elapsed = game.stats.elapsed;
      press("KeyD");
      press("Space");
      canvas.dispatchEvent(Object.assign(new Event("pointerdown"), { button: 0 }));
      press("Tab");
      expect(open).toHaveBeenCalledWith(false);
      window.dispatchEvent(new Event("blur"));
      window.dispatchEvent(new Event("focus"));
      expect(game.state).toBe("Paused");
      for (const code of ["KeyF", "KeyR", "KeyW", "ShiftLeft", "Space", "KeyE"]) press(code);
      delta.mockReturnValue(5000);
      frame();
      frame();
      expect(game.stats.elapsed).toBe(elapsed);
      press("Tab");
      frame();
      expect(game.state).toBe("Playing");
      expect(game.stats.elapsed).toBe(elapsed);
      delta.mockReturnValue(1000 / 60);
      frame();
      expect(game.stats.elapsed).toBeCloseTo(elapsed + 1 / 60);
      expect(game.stats.shotsFired).toBe(0);
      expect(game.player.position).toEqual({ ...position, y: position.y ?? 0 });
      expect(game.windingUp).toBe(false);
      expect(game.energy.held).toBe(false);
      expect(panel).toHaveBeenCalledOnce();
      frame();
      expect(elements["#seed"]).toMatchObject({ value: "Seed 11 · G1 C1 · Floor 1/1" });
      expect(room.value).toBe("route-0 · entry");
      expect(scene.meshes.filter(mesh => mesh.name === "ground")).toHaveLength(6);
      const [, , rest] = factory.mock.calls[0];
      const final = rest!.find(r => r.extraction)!;
      const ring = scene.getMeshByName("extraction-ring")!;
      expect([ring.position.x, ring.position.z]).toEqual([final.extraction!.x, final.extraction!.z]);
      game.player.position = { ...rest![0].playerSpawn };
      frame();
      expect(room.value).toBe("route-1 · junction");
      expect(scene.meshes.filter(mesh => mesh.name === "lockdown")).toHaveLength(3);
      game.player.health = 0;
      frame();
      expect(dialog.showModal).toHaveBeenCalledOnce();
      restart.dispatchEvent(new Event("click"));
      frame();
      expect(scene.getMeshByName("lockdown")).toBeNull();
      expect(room.value).toBe("route-0 · entry");
      expect(engine.scenes).toHaveLength(1);
      expect(loop).toHaveBeenCalledOnce();
      return;
    }
    const lights = scene.lights.slice();
    const beam = scene.getLightByName("flashlight") as SpotLight;
    function beamPose() {
      beam.computeTransformedInformation();
      return [beam.transformedPosition.asArray(), beam.transformedDirection.asArray()];
    }
    function checkFrozenFrame() {
      const pose = beamPose();
      frame();
      expect(beamPose()).toEqual(pose);
    }
    const materialCount = scene.materials.length;
    function checkLighting() {
      expect(scene.lights).toHaveLength(lights.length);
      lights.forEach((light, i) => expect(scene.lights[i]).toBe(light));
      expect(scene.materials).toHaveLength(materialCount);
    }
    const render = vi.spyOn(scene, "render").mockImplementation(() => {});
    frame();
    expect(energy.value).toContain("100 / 100");
    const arc = scene.getMeshByName("melee")!;
    game.ammo.magazine = game.ammo.reserve = 0;
    window.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyF" }));
    for (let i = 0; i < 8; i++) frame();
    expect(arc.isEnabled()).toBe(false);
    frame();
    expect(arc.isEnabled()).toBe(true);
    expect(scene.getTransformNodeByName("robot-blade")!.isEnabled()).toBe(true);
    expect(scene.getTransformNodeByName("robot-rifle")!.isEnabled()).toBe(false);
    expect(game.meleeArc).toBeDefined();
    expect(game.stats.shotsFired).toBe(0);
    for (let i = 0; i < 9; i++) frame();
    expect(arc.isEnabled()).toBe(false);
    window.dispatchEvent(Object.assign(new Event("keydown"), { code: "ShiftLeft" }));
    frame();
    expect(ability.value).toBe("Dashing");
    window.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyD" }));
    frame();
    expect(ability.value).toBe("Dashing");
    expect(canvas.toggleAttribute).toHaveBeenCalledWith("data-playing", true);
    expect(hud.toggleAttribute).toHaveBeenLastCalledWith("data-active", true);
    window.dispatchEvent(new Event("blur"));
    expect(hud.toggleAttribute).toHaveBeenLastCalledWith("data-active", false);
    window.dispatchEvent(new Event("focus"));
    frame();
    restart.dispatchEvent(new Event("click"));
    dialog.close.mockClear();
    frame();
    const count = scene.meshes.filter(mesh => mesh.name !== "impact").length;
    function checkRestoredMeshes() {
      // A shot into the taller perimeter can create one reusable impact flash.
      const flashes = scene.meshes.filter(mesh => mesh.name === "impact");
      expect(flashes.length).toBeLessThanOrEqual(1);
      expect(flashes.some(mesh => mesh.isEnabled())).toBe(false);
      expect(scene.meshes.length - flashes.length).toBe(count);
    }
    const player = scene.getMeshByName("player")!;
    const spawn = player.position.clone();
    const camera = scene.activeCamera as ArcRotateCamera;
    const target = camera.getTarget().clone();
    const aim = player.rotation.y;
    const key = () => window.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyW" }));
    for (let i = 1; i <= 5; i++) {
      expect([magazine.value, reserve.value]).toEqual(["30", "120"]);
      canvas.dispatchEvent(Object.assign(new Event("pointerdown"), { button: 0, clientX: 5, clientY: 5 }));
      frame();
      expect([magazine.value, reserve.value]).toEqual(["29", "120"]);
      window.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyR" }));
      frame();
      expect(ammo.value).toContain("Reloading 1.8s");
      expect(canvas.style.cursor).toContain("image/svg+xml");
      window.dispatchEvent(new Event("blur"));
      delta.mockReturnValue(60000);
      const frozen = ammo.value;
      checkFrozenFrame();
      expect(canvas.style.cursor).toBe("");
      expect(ammo.value).toBe(frozen);
      window.dispatchEvent(new Event("focus"));
      frame();
      expect(ammo.value).toBe(frozen);
      page.hidden = true;
      page.dispatchEvent(new Event("visibilitychange"));
      frame();
      page.hidden = false;
      page.dispatchEvent(new Event("visibilitychange"));
      frame();
      expect(ammo.value).toBe(frozen);
      // A long frame without a visibility event is capped at six ticks.
      frame();
      expect(ammo.value).toContain("Reloading 1.7s");
      expect(canvas.style.cursor).toContain("image/svg+xml");
      delta.mockReturnValue(1000 / 60);
      walk("SD", 11);
      walk("WD", 4);
      walk("SD", 5);
      expect(canvas.style.cursor).toBe("");
      expect(waves.value).toBe("Wave 1/2 · 3 left");
      window.dispatchEvent(new Event("blur"));
      window.dispatchEvent(new Event("focus"));
      expect(player.position.equals(spawn)).toBe(false);
      for (let n = 0; n < 1200 && health.value !== "0 / 100"; n++) frame();
      expect(outcome.textContent).toBe("Game over");
      checkMarket();
      expect(canvas.toggleAttribute).toHaveBeenCalledWith("data-hurt", true);
      expect(elements["#damageTaken"]).toMatchObject({ textContent: "100" });
      expect(dialog.showModal).toHaveBeenCalledTimes(i);
      expect(health.value).toBe("0 / 100");
      key();
      canvas.dispatchEvent(Object.assign(new Event("pointerdown"), { button: 0, clientX: 5, clientY: 5 }));
      const before = render.mock.calls.length;
      checkFrozenFrame();
      expect(render).toHaveBeenCalledTimes(before + 1);
      restart.dispatchEvent(new Event("click"));
      expect(dialog.close).toHaveBeenCalledTimes(i);
      canvas.dispatchEvent(Object.assign(new Event("pointerenter"), { clientX: 700, clientY: 200 }));
      frame();
      frame();
      expect(health.value).toBe("100 / 100");
      expect(room.value).toBe("01 · entry");
      expect(player.position.equals(spawn)).toBe(true);
      checkLighting();
      expect(camera.getTarget().equals(target)).toBe(true);
      expect(player.rotation.y).toBe(aim);
      checkRestoredMeshes();
      expect(scene.getMeshByName("projectile")).toBeNull();
      expect(scene.getMeshByName("crawler-0")).toBeNull();
      expect(waves.value).toBe("");
    }
    function walk(keys: string, units: number) {
      for (const code of keys) window.dispatchEvent(Object.assign(new Event("keydown"), { code: "Key" + code }));
      for (let i = 0; i < units * 12; i++) {
        const before = camera.target.clone();
        frame();
        expect(camera.target.subtract(before).length()).toBeLessThan(0.1);
      }
      for (const code of keys) window.dispatchEvent(Object.assign(new Event("keyup"), { code: "Key" + code }));
    }
    const extract = (repeat = false) => window.dispatchEvent(
      Object.assign(new Event("keydown"), { code: "KeyE", repeat }),
    );
    const idle = { right: 0, up: 0 };
    const no = () => false;
    function clearWaves(counts: number[]) {
      for (const [index, amount] of counts.entries()) {
        if (index) game.advance(2, idle, no);
        game.advance(arrivalDelay, idle, no);
        expect(game.enemies.size).toBe(amount);
        // Control target placement while exercising real firing, impact, reload and loot.
        game.player.aim = { x: -1, z: 0 };
        for (const enemy of game.enemies) {
          enemy.state = "AttackRecovery";
          enemy.attackRemaining = 10;
          enemy.position = { x: game.player.position.x - 0.7, z: game.player.position.z };
        }
        for (let shot = 0; shot < 4 * amount; shot++) {
          if (!game.ammo.magazine) game.advance(2, idle, no, () => true);
          game.advance(0.1, idle, () => true);
        }
        expect(game.enemies.size).toBe(0);
        frame();
      }
    }
    for (let run = 1; run <= 3; run++) {
      expect(game.extraction?.unlocked).toBe(false);
      walk("SD", 11);
      walk("WD", 4);
      walk("SD", 13);
      checkLighting();
      expect(room.value).toBe("02 · combat");
      expect(scene.meshes.filter(m => m.name === "lockdown")).toHaveLength(2);
      expect(scene.meshes.filter(mesh => mesh.name.startsWith("crawler-"))).toHaveLength(3);
      clearWaves([3, 5]);
      expect(game.extraction?.unlocked).toBe(false);
      walk("SA", 4);
      walk("SD", 12);
      checkLighting();
      expect(room.value).toBe("03 · final");
      clearWaves([4, 6, 8]);
      expect(elements["#extraction"]).toMatchObject({ value: "Extraction ready · Final east" });
      extract();
      expect(game.state).toBe("Playing");
      walk("WD", 3.5);
      walk("SD", 7.5);
      walk("SA", 3.5);
      walk("SD", 11.5);
      expect(elements["#extraction"]).toMatchObject({ value: "Press E to extract" });
      extract(true);
      expect(game.state).toBe("Playing");
      extract();
      extract();
      window.dispatchEvent(new Event("blur"));
      window.dispatchEvent(new Event("focus"));
      expect(game.state).toBe("Victorious");
      expect(dialog.showModal).toHaveBeenCalledTimes(5 + run);
      expect(outcome.textContent).toBe("Victory");
      checkMarket();
      expect(game.stats).toMatchObject({ enemiesDefeated: 26, shotsFired: 104, hits: 104,
        roomsCleared: 2, pickups: 8, damageTaken: 0 });
      expect(game.gear.collected).toBe(1); // E near the final wave collected gear before extraction.
      checkFrozenFrame();
      const frozen = game.stats;
      game.advance(5, idle, () => true);
      expect(game.stats).toEqual(frozen);
      expect(elements["#hits"]).toMatchObject({ textContent: "104" });
      restart.dispatchEvent(new Event("click"));
      frame();
      expect(game.state).toBe("Playing");
      expect(Object.values(game.stats).every(n => n === 0)).toBe(true);
      expect(game.pickups.size).toBe(0);
      checkLighting();
      expect(game.visitedRooms.size).toBe(1);
      expect(game.energy.current).toBe(100);
      expect(game.ammo.reserve).toBe(120);
      checkRestoredMeshes();
      expect(room.value).toBe("01 · entry");
    }
    window.dispatchEvent(Object.assign(new Event("keydown"), { code: "Digit3" }));
    for (let i = 0; i < 15; i++) frame();
    // Fire while moving on the landing tick, before camera follow.
    game.player.position = { x: 3.25, z: 4, y: 1 };
    game.player.grounded = false;
    frame();
    frame();
    expect(game.player.lastGroundedY).toBe(0);
    game.player.position.y = 0.76;
    game.player.verticalSpeed = -1;
    const click = { clientX: 600, clientY: 300, button: 0 };
    const point = projectPointer(camera, canvas.getBoundingClientRect(), click)!;
    const targetPoint = game.targetUnderPointer(projectPointer(camera, canvas.getBoundingClientRect(), click, 8)!, point);
    key();
    canvas.dispatchEvent(Object.assign(new Event("pointerdown"), click));
    frame();
    const [shot] = game.shots;
    expect(game.player.lastGroundedY).toBeCloseTo(0.75, 3);
    expect(shot.pistol).toBe(true);
    const dx = targetPoint.x - shot.position.x;
    const dz = targetPoint.z - shot.position.z;
    expect(dx * shot.velocity.z - dz * shot.velocity.x).toBeCloseTo(0, 3);
    expect(dx * shot.velocity.x + dz * shot.velocity.z).toBeGreaterThan(0);
    const muzzle = scene.getTransformNodeByName("robot-muzzle")!.absolutePosition;
    expect(shot.height).toBeCloseTo(muzzle.y, 4);
    expect(shot.position.x).toBeCloseTo(muzzle.x, 4);
    expect(shot.position.z).toBeCloseTo(muzzle.z, 4);
    expect(dz * shot.velocity.y! - (targetPoint.y - shot.height) * shot.velocity.z).toBeCloseTo(0, 3);
    expect(shot.velocity.y).toBeLessThan(0);
    restart.dispatchEvent(new Event("click"));
    expect(game.player.lastGroundedY).toBe(0);

    expect(scene.meshes.filter(mesh => mesh.name === "ground")).toHaveLength(3);
    expect(engine.scenes).toHaveLength(1);
    expect(loop).toHaveBeenCalledTimes(1);
    expect(keys.mock.calls.filter(([name]) => name === "keydown")).toHaveLength(1);
    expect(clicks.mock.calls.filter(([name]) => name === "pointerdown")).toHaveLength(2);
  } finally {
    draw.mockRestore();
    vi.mocked((await import("./backpack-panel")).createBackpackPanel).mockRestore();
    audioFactory.mockRestore();
    factory.mockRestore();
    vi.unstubAllGlobals();
    vi.doUnmock("@babylonjs/core/Engines/engine");
    engine.dispose();
  }
});
