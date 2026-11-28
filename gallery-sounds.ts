// Share one audio context across gestures. Browsers may suspend it until user activation.
let audio: AudioContext | undefined;
let nextTickTime = 0;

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

function click(context: AudioContext, pitch: number, duration: number, volume: number, now = context.currentTime) {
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

export async function playCenterTicks(count: number) {
  // Avoid queuing old scroll sounds while autoplay is blocked.
  const requestedAt = performance.now();
  const context = audio?.state === 'running' ? audio : await prepareGalleryAudio();
  if (!context || context.state !== 'running' || performance.now() - requestedAt > 120) return;
  const spacing = Math.min(0.016, 0.045 / count);
  nextTickTime = Math.max(nextTickTime, context.currentTime);
  for (let i = 0; i < count; i++) {
    click(context, 1300, 0.018, 0.075, nextTickTime);
    nextTickTime += spacing;
  }
}

export async function playStyleClick() {
  const pressedAt = performance.now();
  const context = await prepareGalleryAudio();
  // Discard stale cues if the browser deferred playback until a later gesture.
  if (context && performance.now() - pressedAt < 200) click(context, 820, 0.036, 0.095);
}
