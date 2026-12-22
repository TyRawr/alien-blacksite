import { materializeSeconds, type EnemyDefinition } from "./game-core/enemies";

type DeathSound = EnemyDefinition["deathSound"];
type Gun = "pistol" | "rifle" | "shotgun" | "launcher" | "flamethrower";
type ReloadStage = "release" | "seat";
type ImpactKind = "surface" | "enemy" | "melee";

const channelNames = ["effects", "menu", "music", "ambience", "menuMusic"] as const;
type Channel = typeof channelNames[number];
type Levels = Record<Channel, number> & { master: number; muted: boolean };

// Create the browser audio context inside a user gesture, never on a simulation tick.
export function combatAudio(canvas: HTMLCanvasElement, track?: HTMLAudioElement) {
  let context: AudioContext | undefined;
  let launchSound: AudioBuffer | undefined;
  let detonation: AudioBuffer | undefined;
  let roar: AudioBuffer | undefined;
  let torch: { source: AudioBufferSourceNode; gain: AudioParam; level: number } | undefined;
  let teleportSound: AudioBuffer | undefined;
  let blade: AudioBuffer | undefined;
  let whoosh: AudioBuffer | undefined;
  let blast: AudioBuffer | undefined;
  let rasp: AudioBuffer | undefined;
  let spit: AudioBuffer | undefined;
  let groan: AudioBuffer | undefined;
  const impacts: Partial<Record<ImpactKind, AudioBuffer>> = {};
  const reloads = new Map<string, AudioBuffer>();
  let nextGroan = 0;
  let channels: Record<Channel, GainNode> | undefined;
  let mixLevels: Levels | undefined;
  let master: GainNode | undefined;
  let musicSource: MediaElementAudioSourceNode | undefined;
  let musicChannel: "menuMusic" | "music" = "menuMusic";

  function playMusic() {
    if (!track?.paused) return;
    // Autoplay may be blocked until the first pointer or keyboard gesture.
    void track.play().catch(error => {
      if (error.name !== "NotAllowedError" && error.name !== "AbortError")
        console.warn("Music playback failed", error);
    });
  }
  function music(mode: "menu" | "raid") {
    if (!track) return;
    const next = mode === "menu" ? "menuMusic" : "music";
    if (next !== musicChannel && musicSource && channels) {
      musicSource.disconnect();
      musicSource.connect(channels[next]);
    }
    musicChannel = next;
    if (!musicSource && mixLevels) mix(mixLevels);
    if (mode === "raid") track.currentTime = 0;
    playMusic();
  }
  function unlock() {
    if (!window.AudioContext) return playMusic();
    context ??= new window.AudioContext();
    if (!master) {
      master = context.createGain();
      master.connect(context.destination);
      channels = { effects: context.createGain(), menu: context.createGain(),
        music: context.createGain(), ambience: context.createGain(), menuMusic: context.createGain() };
      for (const channel of Object.values(channels)) channel.connect(master);
      if (track) {
        musicSource = context.createMediaElementSource(track);
        musicSource.connect(channels[musicChannel]);
        track.volume = 1;
      }
      if (mixLevels) mix(mixLevels);
    }
    if (context.state === "suspended") void context.resume();
    playMusic();
  }
  canvas.addEventListener("pointerdown", unlock);
  function mix(levels: Levels) {
    mixLevels = levels;
    const volume = levels.muted ? 0 : levels.master / 100;
    // Before the first gesture the media element can play without a Web Audio graph.
    if (!master || !channels) {
      if (track) track.volume = volume * levels[musicChannel] / 100;
      return;
    }
    master.gain.value = volume;
    for (const name of channelNames) channels[name].gain.value = levels[name] / 100;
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
  const lasers: Partial<Record<"pistol" | "rifle", AudioBuffer>> = {};
  function laser(gun: "pistol" | "rifle") {
    if (context?.state === "running") play(context, lasers[gun] ??= createLaser(context, gun));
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
  function teleport() {
    if (context?.state === "running") play(context, teleportSound ??= createTeleport(context));
  }
  function meleeSwing() {
    if (context?.state === "running") play(context, blade ??= createBladeSweep(context));
  }
  function jetpack() {
    if (context?.state === "running") play(context, whoosh ??= createWhoosh(context));
  }
  function flame(level: number) {
    if (!context || !channels) return;
    const now = context.currentTime;
    if (level <= 0) {
      if (torch) {
        torch.gain.setTargetAtTime(0, now, .006);
        torch.source.stop(now + .04);
        torch = undefined;
      }
      return;
    }
    if (context.state !== "running") return;
    if (!torch) {
      const source = context.createBufferSource();
      source.buffer = roar ??= createRoar(context);
      source.loop = true;
      const volume = context.createGain();
      volume.gain.value = 0;
      source.connect(volume).connect(channels.effects);
      source.start();
      torch = { source, gain: volume.gain, level: 0 };
    }
    if (torch.level !== level) {
      torch.gain.setTargetAtTime(.75 * level, context.currentTime, .024);
      torch.level = level;
    }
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
  const deaths = new Map<DeathSound, { clips: AudioBuffer[]; next: number }>();
  function enemyDeath(kind: DeathSound) {
    if (context?.state !== "running") return;
    let bank = deaths.get(kind);
    if (!bank) {
      bank = { clips: [], next: 0 };
      deaths.set(kind, bank);
    }
    const clip = bank.clips[bank.next] ??= createSplatter(context, kind);
    bank.next = (bank.next + 1) % 3;
    play(context, clip);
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
  return { unlock, mix, music, menuClick, reload, laser, teleport, meleeSwing, jetpack, flame, launch, detonate, shotgunBlast, enemyDeath, crawlerAttack, spitterAttack, hurt, impact };
}

// Two rising tones settle into a fifth over a soft rush of air.
function createTeleport(context: AudioContext) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * materializeSeconds), rate);
  const samples = buffer.getChannelData(0);
  const turn = 2 * Math.PI / rate;
  const cutoff = 1 - Math.exp(-turn * 1050);
  let low = 0, high = 0, air = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / samples.length;
    const rise = 1 - (1 - t) ** 3;
    low += turn * (135 + 305 * rise);
    high += turn * (345 + 315 * rise);
    air += cutoff * (Math.random() * 2 - 1 - air);
    const shimmer = Math.sin(high + .35 * Math.sin(2 * low));
    const envelope = Math.min(1, t * 16) * (1 - t * t) ** 2;
    samples[i] = envelope * (.085 * Math.sin(low) + .055 * shimmer + .24 * air);
  }
  return buffer;
}

// A short rush of air that drops into the low mids as the blade slows.
function createBladeSweep(context: AudioContext) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * .2), rate);
  const samples = buffer.getChannelData(0);
  const bass = 1 - Math.exp(-2 * Math.PI * 75 / rate);
  let air = 0, body = 0, sub = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / samples.length;
    const cutoff = 1 - Math.exp(-2 * Math.PI * (180 + 550 * (1 - t) ** 2) / rate);
    air += cutoff * (Math.random() * 2 - 1 - air);
    body += cutoff * (air - body);
    sub += bass * (body - sub);
    const envelope = Math.sin(Math.PI * Math.sqrt(t)) ** 2;
    samples[i] = .32 * envelope * Math.tanh(4 * (body - sub));
  }
  return buffer;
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

// Crossfade the extra tail into the head so turbulence flows across the loop seam.
function createRoar(context: AudioContext) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, 3 * rate, rate);
  const samples = buffer.getChannelData(0);
  const overlap = Math.round(.15 * rate);
  const filter = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / rate);
  const bass = filter(175), rumble = filter(38), cutoff = filter(800);
  let low = 0, sub = 0, stage1 = 0, stage2 = 0, sample = 0;
  for (let i = 0; i < samples.length + overlap; i++) {
    const noise = Math.random() * 2 - 1;
    low += bass * (noise - low);
    sub += rumble * (low - sub);
    // Filter after saturation to remove its upper harmonics as well as the hiss.
    const body = .47 * Math.tanh(2.5 * (low - sub));
    stage1 += cutoff * (body - stage1);
    stage2 += cutoff * (stage1 - stage2);
    sample += cutoff * (stage2 - sample);
    if (i < samples.length) samples[i] = sample;
    else {
      const j = i - samples.length;
      const angle = Math.PI * .5 * j / overlap;
      samples[j] = sample * Math.cos(angle) + samples[j] * Math.sin(angle);
    }
  }
  return buffer;
}

// A soft band of air that rises quickly and darkens as the thrusters cut out.
function createWhoosh(context: AudioContext) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * .22), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let air = 0, low = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / (samples.length - 1);
    const envelope = Math.min(1, t * 5) * (1 - t) ** 2;
    air += (.32 - .23 * t) * (Math.random() * 2 - 1 - air);
    low += .055 * (air - low);
    samples[i] = .045 * (air - low) * envelope;
  }
  return buffer;
}

// A descending carrier, a detuned overtone and a short electronic reflection.
// Keep the rifle tail within the 100 ms interval between automatic shots.
function createLaser(context: AudioContext, gun: "pistol" | "rifle") {
  const pistol = gun === "pistol";
  const rate = context.sampleRate;
  const duration = pistol ? .19 : .098;
  const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
  const samples = buffer.getChannelData(0);
  const delay = Math.round(rate * (pistol ? .042 : .022));
  let phase = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const pitch = pistol ? 220 + 1870 * Math.exp(-29*t) : 145 + 1230 * Math.exp(-47*t);
    phase += 2 * Math.PI * pitch / rate;
    const beam = Math.sin(phase) + .27 * Math.sin(phase * 2.018)
      + (pistol ? .12 : .52) * Math.sin(phase * .5);
    const echo = i >= delay ? samples[i - delay] * .21 : 0;
    const attack = Math.min(1, t / .002);
    const tail = Math.min(1, (duration - t) / .012);
    samples[i] = tail * (attack * .22 * beam * Math.exp(-t * (pistol ? 17 : 27)) + echo);
  }
  return buffer;
}

const splatters = {
  crawler: { duration: .4, pitch: 156, drops: 23, secondBurst: 0 },
  spitter: { duration: .66, pitch: 105, drops: 36, secondBurst: .135 },
} satisfies Record<DeathSound, { duration: number; pitch: number; drops: number; secondBurst: number }>;

function createSplatter(context: AudioContext, kind: DeathSound) {
  const { duration, pitch, drops, secondBurst } = splatters[kind];
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
  const samples = buffer.getChannelData(0);
  // A soft low impact under a ragged burst of filtered noise.
  function rupture(at: number, gain: number) {
    let wet = 0, low = 0;
    const start = Math.floor(at * rate);
    for (let i = start; i < samples.length; i++) {
      const t = (i - start) / rate;
      const noise = Math.random() * 2 - 1;
      wet += (.3 + .16 * Math.sin(180*t)) * (noise - wet);
      low += .055 * (noise - low);
      const body = Math.sin(2*Math.PI * pitch * (.42*t + .018*(1 - Math.exp(-52*t))));
      const splash = (wet - low) * (.8 + .25*Math.sin(273*t)) + .7*low;
      samples[i] += gain * Math.min(1, t*500) *
        (.28*body*Math.exp(-32*t) + splash*Math.exp(-16*t));
    }
  }
  rupture(0, .9);
  if (secondBurst) rupture(secondBurst, .56);

  // Stagger small liquid pops. The Spitter's larger bubbles break later.
  for (let n = 0; n < drops; n++) {
    const start = Math.floor(rate * (.012 + (duration - .11) * Math.random() ** 2));
    const hz = pitch * (1.4 + 6 * Math.random() ** 2);
    const life = .02 + .05 * Math.random();
    const gain = (.075 + .1 * Math.random()) * (1 - start / samples.length);
    const count = Math.floor(rate * life);
    for (let j = 0; j < count; j++) {
      const u = j / count;
      const phase = 2*Math.PI*hz*(j / rate)*(1 + .65*u);
      samples[start + j] += gain * Math.sin(Math.PI*u) * (1-u) * Math.sin(phase);
    }
  }
  for (let i = 0; i < samples.length; i++) {
    const fade = Math.min(1, (samples.length - 1 - i) / (.04 * rate));
    samples[i] = .56 * Math.tanh(samples[i] * 1.45) * fade;
  }
  return buffer;
}
