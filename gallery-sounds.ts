export function mountSounds(signal: AbortSignal) {
  let context: AudioContext | undefined;
  let loading: Promise<AudioBuffer> | undefined;
  let nextTick = 0;

  function sample(audio: AudioContext) {
    loading ??= fetch('/audio/mechanical-click.wav')
      .then(async response => {
        if (!response.ok) throw new Error('Click sample unavailable');
        return audio.decodeAudioData(await response.arrayBuffer());
      })
      .catch(error => { loading = undefined; throw error; });
    return loading;
  }

  function getContext() {
    if (!context && typeof AudioContext !== 'undefined') {
      context = new AudioContext({ latencyHint: 'interactive' });
    }
    return context;
  }

  async function enable() {
    try {
      const audio = getContext();
      if (!audio) return;
      if (audio.state !== 'running') await audio.resume();
      await sample(audio);
    } catch {
      // Audio is optional when the browser or device blocks playback.
    }
  }

  for (const event of ['pointerdown', 'pointerup', 'keydown', 'click']) {
    document.addEventListener(event, e => {
      if (e.isTrusted && context?.state !== 'running') void enable();
    }, { capture: true, passive: true, signal });
  }


  async function play(count: number, rate: number, volume: number) {
    try {
      const audio = getContext();
      if (!audio) return;
      if (audio.state !== 'running') {
        return;
      }
      const buffer = await sample(audio);
      if (audio.state !== 'running') return;
      const spacing = Math.min(0.022, 0.07 / count);
      nextTick = Math.max(audio.currentTime, nextTick);
      for (let i = 0; i < count; i++) {
        const source = audio.createBufferSource();
        const gain = audio.createGain();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        gain.gain.value = volume;
        source.connect(gain).connect(audio.destination);
        source.onended = () => { source.disconnect(); gain.disconnect(); };
        source.start(nextTick);
        nextTick += spacing;
      }
    } catch {
      // Audio is optional when the browser or device blocks playback.
    }
  }

  function playCenterTicks(count: number) { return play(count, 1.1, 0.8); }
  function playStyleClick() { return play(1, 0.82, 1); }
  return { playCenterTicks, playStyleClick, disposeSounds() {
    if (context) void context.close();
  } };
}
