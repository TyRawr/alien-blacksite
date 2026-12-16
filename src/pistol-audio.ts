// Create the browser audio context inside a user gesture, never on a simulation tick.
export function pistolAudio(canvas: HTMLCanvasElement) {
  let context: AudioContext | undefined;
  canvas.addEventListener("pointerdown", () => {
    if (!window.AudioContext) return;
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
  });
  return () => {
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
    tone.connect(envelope).connect(context.destination);
    tone.start(now);
    tone.stop(now + .1);
  };
}
