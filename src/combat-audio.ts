type Gun = "pistol" | "rifle" | "shotgun" | "launcher" | "flamethrower";
type ReloadStage = "release" | "seat";
type ImpactKind = "surface" | "enemy" | "melee";

// Create the browser audio context inside a user gesture, never on a simulation tick.
export function combatAudio(canvas: HTMLCanvasElement) {
  let context: AudioContext | undefined;
  let launchSound: AudioBuffer | undefined;
  let detonation: AudioBuffer | undefined;
  let roar: AudioBuffer | undefined;
  let blast: AudioBuffer | undefined;
  let rasp: AudioBuffer | undefined;
  let spit: AudioBuffer | undefined;
  let groan: AudioBuffer | undefined;
  const impacts: Partial<Record<ImpactKind, AudioBuffer>> = {};
  const reloads = new Map<string, AudioBuffer>();
  let nextGroan = 0;
  let channels: Record<"effects" | "menu" | "music" | "ambience", GainNode> | undefined;
  let master: GainNode | undefined;
  function unlock() {
    if (!window.AudioContext) return;
    context ??= new window.AudioContext();
    if (!master) {
      master = context.createGain();
      master.connect(context.destination);
      channels = { effects: context.createGain(), menu: context.createGain(),
        music: context.createGain(), ambience: context.createGain() };
      for (const channel of Object.values(channels)) channel.connect(master);
    }
    if (context.state === "suspended") void context.resume();
  }
  canvas.addEventListener("pointerdown", unlock);
  function mix(levels: { muted: boolean; master: number; effects: number; menu: number; music: number; ambience: number }) {
    if (!master || !channels) return;
    master.gain.value = levels.muted ? 0 : levels.master / 100;
    for (const name of ["effects", "menu", "music", "ambience"] as const)
      channels[name].gain.value = levels[name] / 100;
  }
  function menuClick() {
    if (!context || !channels) return;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.frequency.value = 740;
    gain.gain.setValueAtTime(.045, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .055);
    tone.connect(gain).connect(channels.menu);
    tone.start();
    tone.stop(context.currentTime + .06);
  }
  function snap() {
    if (!context) return;
    const now = context.currentTime;
    const tone = context.createOscillator();
    const envelope = context.createGain();
    tone.type = "triangle";
    tone.frequency.setValueAtTime(1900, now);
    tone.frequency.exponentialRampToValueAtTime(105, now + .065);
    envelope.gain.setValueAtTime(.001, now);
    envelope.gain.linearRampToValueAtTime(.28, now + .002);
    envelope.gain.exponentialRampToValueAtTime(.001, now + .095);
    tone.connect(envelope).connect(channels!.effects);
    tone.start(now);
    tone.stop(now + .1);
  }

  function play(context: AudioContext, buffer: AudioBuffer) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = .94 + Math.random() * .12;
    const volume = context.createGain();
    volume.gain.value = .75;
    source.connect(volume).connect(channels!.effects);
    source.start();
  }
  function flame() {
    if (context?.state === "running") play(context, roar ??= createRoar(context));
  }
  function launch() {
    if (context?.state === "running") play(context, launchSound ??= createLauncherSound(context, false));
  }
  function detonate() {
    if (context?.state === "running") play(context, detonation ??= createLauncherSound(context, true));
  }
  function shotgunBlast() {
    if (context?.state === "running") play(context, blast ??= createBlast(context));
  }
  function crawlerAttack() {
    if (context?.state === "running") play(context, rasp ??= createRasp(context));
  }
  function spitterAttack() {
    if (context?.state === "running") play(context, spit ??= createSpit(context));
  }
  function hurt() {
    if (context?.state !== "running" || context.currentTime < nextGroan) return;
    nextGroan = context.currentTime + .34;
    play(context, groan ??= createGroan(context));
  }
  function impact(kind: ImpactKind) {
    if (context?.state === "running") play(context, impacts[kind] ??= createImpact(context, kind));
  }
  function reload(gun: Gun, stage: ReloadStage) {
    if (context?.state !== "running") return;
    const key = gun + stage;
    let buffer = reloads.get(key);
    if (!buffer) {
      buffer = createReload(context, gun, stage);
      reloads.set(key, buffer);
    }
    play(context, buffer);
  }
  return { unlock, mix, menuClick, reload, snap, flame, launch, detonate, shotgunBlast, crawlerAttack, spitterAttack, hurt, impact };
}

// Two rising bubbles under a longer breath of escaping pressure.
function createSpit(context: AudioContext) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * .36), rate);
  const samples = buffer.getChannelData(0);
  const bubble = (age: number, pitch: number) => age < 0 || age > .11 ? 0 :
      Math.sin(Math.PI * age / .11) ** 2 * Math.sin(2 * Math.PI * age * (pitch + 1680 * age));
  let air = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    air += .18 * (Math.random() * 2 - 1 - air);
    const hiss = air * Math.min(1, t / .035) * Math.exp(-7 * t);
    samples[i] = (.15 * bubble(t, 245) + .095 * bubble(t - .072, 390) + .55 * hiss)
      * Math.min(1, (.36 - t) / .05);
  }
  return buffer;
}

// A short rush of air over a descending, uneven two-voice growl.
function createRasp(context: AudioContext) {
  const rate = context.sampleRate;
  const duration = .24;
  const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
  const samples = buffer.getChannelData(0);
  // Roll off the hiss and sharp growl harmonics above 1.8 kHz.
  const smoothing = 1 - Math.exp(-2 * Math.PI * 1800 / rate);
  let filtered = 0;
  let phase = 0;
  let noise = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const pulse = Math.sin(2 * Math.PI * 34 * t);
    phase += 2 * Math.PI * (72 + 215 * Math.exp(-19 * t) + 10 * pulse) / rate;
    const growl = Math.tanh(2 * Math.sin(phase) + Math.sin(phase * 1.53));
    noise += .38 * (Math.random() * 2 - 1 - noise);
    const progress = t / duration;
    const swipe = noise * .64 * Math.exp(-7.36 * progress);
    const throat = growl * (.16 + .06 * pulse) * Math.exp(-3.2 * progress);
    filtered += smoothing * (swipe + throat - filtered);
    const rise = Math.min(1, t / .02);
    const fadeIn = rise * rise * (3 - 2 * rise);
    samples[i] = filtered * fadeIn * Math.min(1, (duration - t) / .04);
  }
  return buffer;
}

// A strained "uh" with a falling pitch and two closing vowel resonances.
function createGroan(context: AudioContext) {
  const rate = context.sampleRate;
  const duration = .42;
  const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
  const samples = buffer.getChannelData(0);
  const tau = 2 * Math.PI;
  let phase = 0, breath = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const open = Math.exp(-5 * t);
    const pitch = 78 + 68 * open + 4 * Math.sin(tau * 7 * t);
    phase += pitch / rate;
    const age = (phase % 1) / pitch;
    const vowel = Math.sin(tau * (390 + 215 * open) * age) * Math.exp(-350 * age)
      + .48 * Math.sin(tau * (960 + 230 * open) * age) * Math.exp(-540 * age);
    breath += .18 * (Math.random() * 2 - 1 - breath);
    const voice = .29 * vowel + .13 * Math.sin(tau * phase) + .14 * breath;
    samples[i] = voice * Math.min(1, t / .025, (duration - t) / .24) * (.6 + .4 * open);
  }
  return buffer;
}

function createImpact(context: AudioContext, kind: ImpactKind) {
  const rate = context.sampleRate;
  const flesh = kind === "enemy";
  const duration = kind === "melee" ? .18 : flesh ? .15 : .09;
  const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
  const samples = buffer.getChannelData(0);
  const tau = 2 * Math.PI;
  let pulp = 0;
  const cutoff = 1 - Math.exp(-tau * 1050 / rate);
  let grit = 0, filtered = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const noise = Math.random() * 2 - 1;
    const fade = Math.min(1, t / .002, (duration - t) / .015);
    if (kind === "melee") {
      // A blade scrape over a heavier, falling body impact.
      pulp += .32 * (noise - pulp);
      const chop = Math.sin(tau * (68 * t + 3.1 * (1 - Math.exp(-55 * t))));
      const slice = (noise - pulp) * Math.exp(-85 * t) + pulp * Math.exp(-32 * t);
      samples[i] = fade * (.17 * chop * Math.exp(-21 * t) + .075 * slice);
    } else if (flesh) {
      // Low, falling thump with a second damp slap just behind it.
      pulp += .16 * (noise - pulp);
      const thud = Math.sin(tau * (78 * t + 2.8 * (1 - Math.exp(-45 * t))));
      const slap = Math.exp(-60 * t) + .7 * Math.exp(-110 * Math.abs(t - .032));
      samples[i] = fade * (.115 * thud * Math.exp(-25 * t) + .11 * pulp * slap);
    } else {
      // A short low knock with the sharp edge filtered out of the grit.
      grit += cutoff * (noise - grit);
      filtered += cutoff * (grit - filtered);
      const knock = Math.sin(tau * (225 * t + 1.4 * (1 - Math.exp(-110 * t))));
      samples[i] = fade * (.055 * knock * Math.exp(-68 * t) + .13 * filtered * Math.exp(-80 * t));
    }
  }
  return buffer;
}

// Two mechanical contacts with a short sliding sound between them.
function createReload(context: AudioContext, gun: Gun, stage: ReloadStage) {
  const rifle = gun === "rifle";
  const seating = stage === "seat";
  const spacing = gun === "flamethrower" ? .22 : gun === "launcher" ? .19 : gun === "shotgun" ? .145 : rifle ? .115 : .065;
  const pitch = (gun === "flamethrower" ? 155 : gun === "launcher" ? 185 : gun === "shotgun" ? 245 : rifle ? 330 : 620) * (seating ? .78 : 1);
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * (spacing + .12)), rate);
  const samples = buffer.getChannelData(0);
  function click(t: number, hz: number, noise: number) {
    if (t < 0) return 0;
    const phase = 2 * Math.PI * hz * t;
    const metal = Math.sin(phase) + .45 * Math.sin(phase * 2.71);
    return Math.min(1, t * 1200) * (.09 * metal * Math.exp(-58 * t) + .14 * noise * Math.exp(-140 * t));
  }
  let slide = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const noise = Math.random() * 2 - 1;
    slide += (rifle ? .22 : .4) * (noise - slide);
    const scrape = t < spacing ? .075 * slide * Math.sin(Math.PI * t / spacing) : 0;
    const hiss = gun === "flamethrower" ? .09 * (noise - slide) * Math.sin(Math.PI * i / samples.length) : 0;
    samples[i] = hiss + scrape + click(t, pitch, noise) * (seating ? .65 : 1)
      + click(t - spacing, pitch * .68, noise) * (seating ? 1.3 : .55);
  }
  return buffer;
}

// Broad initial crack, downward bass sweep and two short pump contacts.
function createBlast(context: AudioContext) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * .68), rate);
  const samples = buffer.getChannelData(0);
  let rumble = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const noise = Math.random() * 2 - 1;
    rumble += .12 * (noise - rumble);
    const boom = Math.sin(2 * Math.PI * (49 * t + 2.8 * (1 - Math.exp(-56 * t))));
    const pump = Math.exp(-90 * Math.abs(t - .37)) + Math.exp(-100 * Math.abs(t - .52));
    const crack = noise * .26 * Math.exp(-40 * t);
    const tail = (.31 * boom + .62 * rumble) * Math.exp(-12 * t);
    samples[i] = Math.min(1, t / .002, (.68 - t) / .03) *
      Math.tanh(crack + tail + pump * (.16 * noise + .09 * Math.sin(1700 * t)));
  }
  return buffer;
}

// A hollow descending launch pulse and a longer noisy impact with a bright tail.
function createLauncherSound(context: AudioContext, burst: boolean) {
  const rate = context.sampleRate;
  const duration = burst ? .72 : .28;
  const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
  const samples = buffer.getChannelData(0);
  let low = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const noise = Math.random() * 2 - 1;
    low += .085 * (noise - low);
    const phase = 2 * Math.PI * ((burst ? 46 : 83) * t + 3 * (1 - Math.exp(-52 * t)));
    const body = Math.sin(phase) * Math.exp(-(burst ? 9 : 18) * t);
    const fade = Math.min(1, t / .003, (duration - t) / .025);
    const ring = Math.sin(2 * Math.PI * 880 * t) * Math.exp(-8 * t);
    samples[i] = fade * Math.tanh(burst
      ? .39 * body + low * Math.exp(-6 * t) + .23 * noise * Math.exp(-42 * t) + .07 * ring
      : .34 * body + (.28 * low + .11 * Math.sin(phase * 2)) * Math.exp(-23 * t));
  }
  return buffer;
}

// Overlap short pressure bursts at the fuel cadence so releasing leaves only a soft tail.
function createRoar(context: AudioContext) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * .24), rate);
  const samples = buffer.getChannelData(0);
  let low = 0, mid = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const noise = Math.random() * 2 - 1;
    low += .024 * (noise - low);
    mid += .15 * (noise - mid);
    const pressure = Math.min(1, t * 130) * (1 - t / .24) ** 1.3;
    const spark = noise * .16 * Math.exp(-120 * t);
    samples[i] = pressure * Math.tanh(2.3 * low + .46 * mid + .045 * noise + spark);
  }
  return buffer;
}
