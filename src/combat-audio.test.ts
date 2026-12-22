import { expect, test, vi } from "vitest";
import { combatAudio } from "./combat-audio";

test("combat sounds are bounded, reusable and gated by audio unlock", () => {
  const samples = new Float32Array(48000 * .24);
  const start = vi.fn();
  const volume = { gain: { value: 1 }, connect: vi.fn() };
  const connect = vi.fn(() => volume);
  const createBuffer = vi.fn(() => ({ getChannelData: () => samples }));
  let now = 0;
  vi.stubGlobal("window", { AudioContext: class {
    state = "running";
    get currentTime() { return now; }
    sampleRate = 48000;
    createBuffer = createBuffer;
    createGain() { return volume; }
    createBufferSource() { return { playbackRate: {}, connect, start }; }
  } });
  try {
    const audio = combatAudio(new EventTarget() as HTMLCanvasElement);
    audio.teleport();
    audio.meleeSwing();
    audio.jetpack();
    audio.launch();
    audio.detonate();
    audio.shotgunBlast();
    audio.reload("pistol", "release");
    audio.crawlerAttack();
    expect(start).not.toHaveBeenCalled();
    audio.unlock();
    audio.crawlerAttack();
    audio.crawlerAttack();
    expect(start).toHaveBeenCalledTimes(2);
    expect(connect).toHaveBeenCalledWith(volume);
    expect(volume.gain.value).toBe(.75);
    expect(createBuffer).toHaveBeenCalledTimes(1);
    expect(createBuffer).toHaveBeenCalledWith(1, samples.length, 48000);
    expect(samples.some(value => Math.abs(value) > .05)).toBe(true);
    expect(samples.every(value => Math.abs(value) < 1)).toBe(true);
    // Keep the first two milliseconds quiet even at peak noise.
    expect(samples.subarray(0, 96).every(value => Math.abs(value) < .025)).toBe(true);
    expect(samples[0]).toBeCloseTo(0);
    expect(samples.at(-1)).toBeCloseTo(0);
    const spit = new Float32Array(48000 * .36);
    createBuffer.mockReturnValueOnce({ getChannelData: () => spit });
    audio.spitterAttack();
    audio.spitterAttack();
    expect(createBuffer).toHaveBeenCalledTimes(2);
    expect(createBuffer).toHaveBeenLastCalledWith(1, spit.length, 48000);
    expect(start).toHaveBeenCalledTimes(4);
    expect(spit.some(value => Math.abs(value) > .05)).toBe(true);
    expect(spit.every(value => Math.abs(value) < 1)).toBe(true);
    expect(spit.at(-1)).toBeCloseTo(0);
    const groan = new Float32Array(48000 * .42);
    createBuffer.mockReturnValueOnce({ getChannelData: () => groan });
    audio.hurt();
    now = .1;
    audio.hurt();
    expect(start).toHaveBeenCalledTimes(5);
    now = .5;
    audio.hurt();
    expect(start).toHaveBeenCalledTimes(6);
    expect(createBuffer).toHaveBeenCalledTimes(3);
    expect(groan.some(value => Math.abs(value) > .1)).toBe(true);
    expect(groan.every(value => Math.abs(value) < 1)).toBe(true);
    expect(groan.at(-1)).toBeCloseTo(0);
    for (const kind of ["surface", "enemy", "melee"] as const) {
      const impact = new Float32Array(48000 * (kind === "surface" ? .09 : kind === "melee" ? .18 : .15));
      createBuffer.mockReturnValueOnce({ getChannelData: () => impact });
      audio.impact(kind);
      audio.impact(kind);
      expect(createBuffer).toHaveBeenLastCalledWith(1, impact.length, 48000);
      expect(impact.some(value => Math.abs(value) > .01)).toBe(true);
      expect(impact.every(value => Math.abs(value) < .25)).toBe(true);
      if (kind === "surface") {
        // The first 5 ms should be a smooth knock, even with random grit.
        const onset = impact.subarray(0, 240);
        expect(onset.every((value, i) => !i || Math.abs(value - onset[i - 1]) < .015)).toBe(true);
      }
      expect(impact.at(-1)).toBeCloseTo(0);
    }
    expect(createBuffer).toHaveBeenCalledTimes(6);
    expect(start).toHaveBeenCalledTimes(12);
    for (const gun of ["pistol", "rifle"] as const) {
      for (const stage of ["release", "seat"] as const) {
        const sound = new Float32Array(gun === "pistol" ? 8880 : 11280);
        createBuffer.mockReturnValueOnce({ getChannelData: () => sound });
        audio.reload(gun, stage);
        audio.reload(gun, stage);
        expect(createBuffer).toHaveBeenLastCalledWith(1, sound.length, 48000);
        expect(sound.some(value => Math.abs(value) > .04)).toBe(true);
        expect(sound.every(value => Math.abs(value) < .5)).toBe(true);
        expect(sound.at(-1)).toBeCloseTo(0);
      }
    }
    expect(createBuffer).toHaveBeenCalledTimes(10);
    expect(start).toHaveBeenCalledTimes(20);
    const blast = new Float32Array(48000 * .68);
    createBuffer.mockReturnValueOnce({ getChannelData: () => blast });
    audio.shotgunBlast();
    audio.shotgunBlast();
    expect(createBuffer).toHaveBeenCalledTimes(11);
    expect(start).toHaveBeenCalledTimes(22);
    expect(blast.every(value => Math.abs(value) < 1)).toBe(true);
    expect(blast.some(value => Math.abs(value) > .2)).toBe(true);
    expect(blast.subarray(16500).some(value => Math.abs(value) > .05)).toBe(true);
    expect(blast.at(-1)).toBeCloseTo(0);
    for (const [play, duration] of [
      [() => audio.reload("flamethrower", "seat"), .22 + .12], [audio.launch, .28], [audio.detonate, .72],
      [() => audio.reload("launcher", "seat"), .31]] as const) {
      const sound = new Float32Array(Math.ceil(48000 * duration));
      createBuffer.mockReturnValueOnce({ getChannelData: () => sound });
      play();
      play();
      expect(createBuffer).toHaveBeenLastCalledWith(1, sound.length, 48000);
      expect(sound.some(value => Math.abs(value) > .04)).toBe(true);
      expect(sound.every(value => Math.abs(value) < 1)).toBe(true);
      expect(sound.at(-1)).toBeCloseTo(0);
    }
    expect(createBuffer).toHaveBeenCalledTimes(15);
    expect(start).toHaveBeenCalledTimes(30);
    const whoosh = new Float32Array(48000 * .22);
    createBuffer.mockReturnValueOnce({ getChannelData: () => whoosh });
    audio.jetpack();
    audio.jetpack();
    expect(createBuffer).toHaveBeenCalledTimes(16);
    expect(start).toHaveBeenCalledTimes(32);
    expect(whoosh.some(value => Math.abs(value) > .005)).toBe(true);
    expect(whoosh.every(value => Math.abs(value) < .04)).toBe(true);
    expect(whoosh.at(-1)).toBeCloseTo(0);

    const blade = new Float32Array(48000 * .2);
    createBuffer.mockReturnValueOnce({ getChannelData: () => blade });
    audio.meleeSwing();
    audio.meleeSwing();
    expect(createBuffer).toHaveBeenCalledTimes(17);
    expect(start).toHaveBeenCalledTimes(34);
    expect(blade.some(value => Math.abs(value) > .05)).toBe(true);
    expect(blade.every(value => Math.abs(value) <= .32)).toBe(true);
    expect(blade.at(-1)).toBeCloseTo(0);

    const arrival = new Float32Array(48000 * .68);
    createBuffer.mockReturnValueOnce({ getChannelData: () => arrival });
    audio.teleport();
    audio.teleport();
    expect(createBuffer).toHaveBeenCalledTimes(18);
    expect(start).toHaveBeenCalledTimes(36);
    expect(arrival.some(value => Math.abs(value) > .05)).toBe(true);
    expect(arrival.every(value => Math.abs(value) < .4)).toBe(true);
    expect(Math.abs(arrival[0])).toBe(0);
    expect(arrival.at(-1)).toBeCloseTo(0);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("master mute preserves separate gameplay/VFX, menu, music and ambience levels", () => {
  const nodes: { gain: { value: number }; connect: ReturnType<typeof vi.fn> }[] = [];
  vi.stubGlobal("window", { AudioContext: class {
    destination = {};
    createGain() {
      const node = { gain: { value: 1 }, connect: vi.fn() };
      nodes.push(node);
      return node;
    }
  } });
  try {
    const audio = combatAudio(new EventTarget() as HTMLCanvasElement);
    audio.unlock();
    audio.unlock();
    const levels = { master: 90, effects: 70, menu: 50, menuMusic: 20, music: 30, ambience: 10, muted: false };
    audio.mix(levels);
    const gains = () => nodes.map(node => node.gain.value);
    expect(gains()).toEqual([.9, .7, .5, .3, .1, .2]);
    for (const channel of nodes.slice(1)) expect(channel.connect).toHaveBeenCalledWith(nodes[0]);
    audio.mix({ ...levels, muted: true });
    expect(gains()).toEqual([0, .7, .5, .3, .1, .2]);
    audio.mix({ ...levels, effects: 0 });
    expect(gains()).toEqual([.9, 0, .5, .3, .1, .2]);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("laser shots sweep down, fade to silence and reuse one buffer per gun", () => {
  const buffers: Float32Array[] = [];
  const start = vi.fn();
  vi.stubGlobal("window", { AudioContext: class {
    state = "running";
    sampleRate = 48000;
    createGain() { return { gain: {}, connect: vi.fn() }; }
    createBufferSource() { return { playbackRate: {}, connect: () => this.createGain(), start }; }
    createBuffer(_: number, length: number) {
      const samples = new Float32Array(length);
      buffers.push(samples);
      return { getChannelData: () => samples };
    }
  } });
  try {
    const audio = combatAudio(new EventTarget() as HTMLCanvasElement);
    audio.laser("pistol");
    expect(start).not.toHaveBeenCalled();
    audio.unlock();
    for (const gun of ["pistol", "rifle"] as const) {
      audio.laser(gun);
      audio.laser(gun);
    }
    expect(start).toHaveBeenCalledTimes(4);
    expect(buffers.map(b => b.length)).toEqual([9120, 4704]);
    for (const b of buffers) {
      const crossings = (offset: number) => b.subarray(offset, offset + 960)
        .filter((v, i) => v > 0 && b[offset + i - 1] <= 0).length;
      expect(crossings(0)).toBeGreaterThan(crossings(2880));
      expect(b.every(v => Math.abs(v) < .5)).toBe(true);
      expect(b.at(-1)).toBeCloseTo(0);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test("death audio varies per kill, reuses clips and gives Spitters a longer splash", () => {
  const buffers: Float32Array[] = [];
  const start = vi.fn();
  vi.stubGlobal("window", { AudioContext: class {
    state = "running";
    sampleRate = 48000;
    createGain() { return { gain: {}, connect: vi.fn() }; }
    createBufferSource() { return { playbackRate: {}, connect: () => this.createGain(), start }; }
    createBuffer(_: number, length: number) {
      const samples = new Float32Array(length);
      buffers.push(samples);
      return { getChannelData: () => samples };
    }
  } });
  try {
    const audio = combatAudio(new EventTarget() as HTMLCanvasElement);
    audio.enemyDeath("crawler");
    expect(start).not.toHaveBeenCalled();
    audio.unlock();
    for (const kind of ["crawler", "spitter"] as const) {
      for (let i = 0; i < 4; i++) audio.enemyDeath(kind);
    }
    expect(start).toHaveBeenCalledTimes(8);
    expect(buffers).toHaveLength(6);
    expect(buffers[3].length).toBeGreaterThan(buffers[0].length);
    expect(buffers[0].some((value, i) => value !== buffers[1][i])).toBe(true);
    for (const clip of buffers) {
      expect(clip[0]).toBeCloseTo(0);
      expect(clip.at(-1)).toBeCloseTo(0);
      expect(clip.some(value => Math.abs(value) > .1)).toBe(true);
      expect(clip.every(value => Math.abs(value) < .6)).toBe(true);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test("a sustained flamethrower uses one continuous loop and fades without retriggering", () => {
  const samples = new Float32Array(48000 * 3);
  const createBuffer = vi.fn(() => ({ getChannelData: () => samples }));
  const setTargetAtTime = vi.fn();
  const start = vi.fn(), stop = vi.fn();
  const volume = () => ({ gain: { value: 1, setTargetAtTime }, connect: vi.fn() });
  const createBufferSource = vi.fn(() => ({ start, stop, loop: false, connect: volume }));
  vi.stubGlobal("window", { AudioContext: class {
    state = "running";
    currentTime = 0;
    sampleRate = 48000;
    createGain = volume;
    createBufferSource = createBufferSource;
    createBuffer = createBuffer;
  } });
  try {
    const audio = combatAudio(new EventTarget() as HTMLCanvasElement);
    audio.flame(1);
    expect(start).not.toHaveBeenCalled();
    audio.unlock();
    audio.flame(.35);
    for (let i = 0; i < 300; i++) audio.flame(1);
    audio.flame(.2);
    expect(createBufferSource).toHaveBeenCalledTimes(1);
    expect(createBufferSource.mock.results[0].value.loop).toBe(true);
    expect(setTargetAtTime.mock.calls.map(c => c[0])).toEqual([.35 * .75, .75, .2 * .75]);
    expect(stop).not.toHaveBeenCalled();
    audio.flame(0);
    audio.flame(0);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(setTargetAtTime.mock.calls.at(-1)?.[0]).toBe(0);
    audio.flame(1);
    expect(start).toHaveBeenCalledTimes(2);
    expect(createBuffer).toHaveBeenCalledTimes(1);
    expect(samples.every(x => Math.abs(x) < .7)).toBe(true);
    // Rapid sample changes would indicate high-frequency hiss.
    const difference = samples.reduce((sum, v, i) => sum + (v - samples[i ? i - 1 : samples.length - 1]) ** 2, 0);
    expect(difference / samples.reduce((sum, v) => sum + v*v, 0)).toBeLessThan(.003);
    // Check every 100 ms interval, including both sides of the loop seam.
    for (let i = 0; i < samples.length; i += 4800) {
      const energy = samples.subarray(i, i + 4800).reduce((sum, v) => sum + v*v, 0);
      expect(Math.sqrt(energy / 4800)).toBeGreaterThan(.025);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test("blocked autoplay retries on unlock and one music source follows menu and raid levels", async () => {
  const source = { connect: vi.fn(), disconnect: vi.fn() };
  const createMediaElementSource = vi.fn(() => source);
  vi.stubGlobal("window", { AudioContext: class {
    destination = {};
    createGain() { return { gain: { value: 1 }, connect: vi.fn() }; }
    createMediaElementSource = createMediaElementSource;
  } });
  try {
    const track = { paused: true, currentTime: 0, volume: 1,
      play: vi.fn(async () => { track.paused = false; }).mockRejectedValueOnce({ name: "NotAllowedError" }) };
    const audio = combatAudio(new EventTarget() as HTMLCanvasElement, track as unknown as HTMLAudioElement);
    const levels = { master: 80, effects: 70, menu: 50, menuMusic: 20, music: 30, ambience: 10, muted: false };
    audio.mix(levels);
    audio.music("menu");
    await Promise.resolve();
    expect(track.volume).toBeCloseTo(.16);
    audio.unlock();
    audio.unlock();
    expect(track.play).toHaveBeenCalledTimes(2);
    expect(createMediaElementSource).toHaveBeenCalledOnce();
    expect(track.volume).toBe(1);
    const menu = source.connect.mock.calls[0][0];
    expect(menu.gain.value).toBe(.2);
    track.currentTime = 12;
    audio.music("raid");
    expect(track.currentTime).toBe(0);
    const raid = source.connect.mock.calls[1][0];
    expect(raid.gain.value).toBe(.3);
    audio.mix({ ...levels, music: 60 });
    expect(raid.gain.value).toBe(.6);
    expect(menu.gain.value).toBe(.2);
    track.currentTime = 40;
    audio.music("menu");
    expect(source.connect).toHaveBeenLastCalledWith(menu);
    expect(track.currentTime).toBe(40);
    expect(source.disconnect).toHaveBeenCalledTimes(2);
    expect(track.play).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
  }
});
