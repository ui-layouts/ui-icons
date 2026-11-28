// Share one audio context across gestures. Browsers may suspend it until user activation.
let audio: AudioContext | undefined;
let lastTick = -Infinity;

export async function prepareGalleryAudio() {
  if (typeof AudioContext === 'undefined') return;
  try {
    audio ??= new AudioContext({ latencyHint: 'interactive' });
    if (audio.state !== 'running') await audio.resume();
    return audio;
  } catch {
    // The gallery remains usable when the browser disallows audio.
  }
}

function click(context: AudioContext, pitch: number, duration: number, volume: number) {
  const now = context.currentTime;
  const tone = context.createOscillator();
  const envelope = context.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(pitch, now);
  tone.frequency.exponentialRampToValueAtTime(pitch * 0.4, now + duration);
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(volume, now + 0.002);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  tone.connect(envelope).connect(context.destination);
  tone.onended = () => {
    tone.disconnect();
    envelope.disconnect();
  };
  tone.start(now);
  tone.stop(now + duration);
}

export function playDragTick() {
  if (!audio || audio.state !== 'running') return;
  // Coalesce fast sweeps and jitter at an icon boundary.
  if (audio.currentTime - lastTick < 0.035) return;
  lastTick = audio.currentTime;
  click(audio, 1300, 0.022, 0.075);
}

export async function playStyleClick() {
  const pressedAt = performance.now();
  const context = await prepareGalleryAudio();
  // Discard stale cues if the browser deferred playback until a later gesture.
  if (context && performance.now() - pressedAt < 200) click(context, 820, 0.036, 0.095);
}
