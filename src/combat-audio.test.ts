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
    for (const [play, duration] of [[audio.flame, .24],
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
    expect(createBuffer).toHaveBeenCalledTimes(16);
    expect(start).toHaveBeenCalledTimes(32);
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
    const levels = { master: 90, effects: 70, menu: 50, music: 30, ambience: 10, muted: false };
    audio.mix(levels);
    const gains = () => nodes.map(node => node.gain.value);
    expect(gains()).toEqual([.9, .7, .5, .3, .1]);
    for (const channel of nodes.slice(1)) expect(channel.connect).toHaveBeenCalledWith(nodes[0]);
    audio.mix({ ...levels, muted: true });
    expect(gains()).toEqual([0, .7, .5, .3, .1]);
    audio.mix({ ...levels, effects: 0 });
    expect(gains()).toEqual([.9, 0, .5, .3, .1]);
  } finally {
    vi.unstubAllGlobals();
  }
});
