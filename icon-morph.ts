const transitions = new WeakMap<HTMLImageElement, { url: string; cancel?: () => void }>();
const size = 192;
const stripWidth = 8;
const band = 23;

function paintLiquid(
  output: CanvasRenderingContext2D,
  buffer: CanvasRenderingContext2D,
  before: HTMLImageElement,
  after: HTMLImageElement,
  progress: number,
) {
  const strength = Math.sin(Math.PI * progress);
  const front = Array.from({ length: size / stripWidth }, (_, column) => {
    const x = (column + .5) * stripWidth / size;
    const swell = Math.sin(Math.PI * 2 * (x - 1.08 * progress));
    const ripple = Math.sin(Math.PI * 2 * (2.2 * x + 1.3 * progress));
    return size + band - (size + 2 * band) * progress + strength * (24 * swell + 8 * ripple);
  });

  output.clearRect(0, 0, size, size);
  function paintStyle(art: HTMLImageElement, incoming: boolean) {
    buffer.globalCompositeOperation = 'source-over';
    buffer.clearRect(0, 0, size, size);
    front.forEach((crest, column) => {
      const x = column * stripWidth;
      const clamp = (y: number) => Math.max(0, Math.min(size, y));
      const top = clamp(crest - band), middle = clamp(crest), bottom = clamp(crest + band);
      const refracted = Math.min(bottom, Math.max(top, middle + (incoming ? -10 : 12) * strength));
      const from = [0, top, refracted, bottom, size];
      const to = [0, top, middle, bottom, size];
      for (let i = 0; i < 4; i++) {
        if (to[i + 1] <= to[i] || from[i + 1] <= from[i]) continue;
        buffer.drawImage(art,
          x * art.naturalWidth / size, from[i] * art.naturalHeight / size,
          stripWidth * art.naturalWidth / size, (from[i + 1] - from[i]) * art.naturalHeight / size,
          x, to[i], stripWidth, to[i + 1] - to[i]);
      }
    });

    // Complementary alpha ramps let the two materials blend across a band.
    buffer.globalCompositeOperation = 'destination-in';
    front.forEach((crest, column) => {
      const mask = buffer.createLinearGradient(0, crest - band, 0, crest + band);
      mask.addColorStop(0, incoming ? 'transparent' : '#000');
      mask.addColorStop(1, incoming ? '#000' : 'transparent');
      const x = column * stripWidth;
      buffer.save();
      buffer.beginPath();
      buffer.rect(x, 0, stripWidth, size);
      buffer.clip();
      buffer.fillStyle = mask;
      buffer.fillRect(x, 0, stripWidth, size);
      buffer.restore();
    });
    output.globalCompositeOperation = incoming ? 'lighter' : 'source-over';
    output.drawImage(buffer.canvas, 0, 0);
  }

  paintStyle(before, false);
  paintStyle(after, true);
  output.globalCompositeOperation = 'source-atop';
  front.forEach((crest, column) => {
    const light = output.createLinearGradient(0, crest - band, 0, crest + band);
    light.addColorStop(0, 'transparent');
    light.addColorStop(.34, 'rgba(255, 255, 255, ' + .5 * strength + ')');
    light.addColorStop(.64, 'rgba(28, 38, 60, ' + .24 * strength + ')');
    light.addColorStop(1, 'transparent');
    output.fillStyle = light;
    output.fillRect(column * stripWidth, Math.floor(crest - band), stripWidth, 2 * band + 1);
  });
  output.globalCompositeOperation = 'source-over';
}

export function setIconImage(image: HTMLImageElement, url: string, transform = false, delay = 0) {
  const previous = transitions.get(image);
  if (previous?.url === url) return;
  previous?.cancel?.();
  transitions.delete(image);
  if (image.getAttribute('src') === url) return;

  if (!transform || !image.complete || !image.naturalWidth ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) {
    image.src = url;
    return;
  }

  const change: { url: string; cancel?: () => void } = { url };
  transitions.set(image, change);
  const next = new Image();
  next.src = url;
  function finish() {
    if (transitions.get(image) !== change) return;
    if (image.isConnected) image.src = url;
    change.cancel?.();
    transitions.delete(image);
  }

  void next.decode().then(() => {
    if (transitions.get(image) !== change) return;
    if (!image.isConnected) {
      finish();
      return;
    }
    const canvas = document.createElement('canvas');
    const scratch = document.createElement('canvas');
    canvas.width = canvas.height = scratch.width = scratch.height = size;
    const output = canvas.getContext('2d'), buffer = scratch.getContext('2d');
    if (!output || !buffer) {
      finish();
      return;
    }
    canvas.className = 'icon-style-layer';
    canvas.setAttribute('aria-hidden', 'true');
    const begin = performance.now() + delay;
    let frame = requestAnimationFrame(tick);
    function tick(now: number) {
      if (!image.isConnected || now - begin >= 1350) {
        finish();
        return;
      }
      if (now >= begin) {
        const t = (now - begin) / 1350;
        paintLiquid(output!, buffer!, image, next, t * t * (3 - 2 * t));
        if (!canvas.isConnected) {
          image.after(canvas);
          image.style.opacity = '0';
        }
      }
      frame = requestAnimationFrame(tick);
    }
    change.cancel = () => {
      cancelAnimationFrame(frame);
      canvas.remove();
      image.style.removeProperty('opacity');
    };
  }, finish);
}
