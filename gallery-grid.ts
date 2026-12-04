import { type Icon, type Style } from './catalog';
import { previewAsset } from './icon-pages';
import { createRefractiveWave } from './gallery-refraction';
import { setIconImage } from './icon-morph';

export function mountGrid(viewport: HTMLElement, select: (icon: Icon) => void, signal: AbortSignal) {
  const canvas = viewport.firstElementChild as HTMLElement;
  let cells = new Map<Icon, HTMLButtonElement>();
  let start: { id: number; x: number; y: number; left: number; top: number } | undefined;
  let dragged = false;

  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || start) return;
    dragged = false;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY,
      left: viewport.scrollLeft, top: viewport.scrollTop };
  }, { signal });
  viewport.addEventListener('pointermove', event => {
    if (!start || start.id !== event.pointerId) return;
    const x = event.clientX - start.x, y = event.clientY - start.y;
    if (!dragged && Math.hypot(x, y) < 5) return;
    if (!dragged) viewport.setPointerCapture(event.pointerId);
    dragged = true;
    viewport.scrollLeft = start.left - x;
    viewport.scrollTop = start.top - y;
  }, { signal });
  function release(event: PointerEvent) {
    if (start?.id === event.pointerId) start = undefined;
  }
  window.addEventListener('pointerup', release, { signal });
  window.addEventListener('pointercancel', release, { signal });
  viewport.addEventListener('lostpointercapture', event => {
    if (event.target === viewport) release(event);
  }, { signal });

  function render(items: Icon[], style: Style, row: Icon[] = []) {
    const rowItems = [...new Set(row)];
    const order = [...new Set(items)].filter(icon => !rowItems.includes(icon));
    order.splice(Math.min(40, Math.floor(order.length / 10) * 10), 0, ...rowItems);
    cells = new Map(order.map(icon => {
      const button = document.createElement('button');
      const image = new Image();
      image.alt = '';
      image.loading = 'lazy';
      image.draggable = false;
      image.src = previewAsset(icon, style);
      button.type = 'button';
      button.setAttribute('aria-label', icon.name);
      button.setAttribute('aria-pressed', 'false');
      button.title = icon.name;
      button.append(image);
      button.onclick = event => {
        if (!dragged || event.detail === 0) select(icon);
      };
      return [icon, button];
    }));
    canvas.replaceChildren(...cells.values());
    viewport.scrollTo(0, 0);
  }

  let selected: HTMLButtonElement | undefined;
  function mark(icon: Icon, reveal = true) {
    selected?.setAttribute('aria-pressed', 'false');
    selected = cells.get(icon);
    selected?.setAttribute('aria-pressed', 'true');
    if (reveal) selected?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function changeStyle(style: Style) {
    const bounds = viewport.getBoundingClientRect();
    for (const [icon, cell] of cells) {
      const rect = cell.getBoundingClientRect();
      const visible = rect.right > bounds.left && rect.left < bounds.right &&
        rect.bottom > bounds.top && rect.top < bounds.bottom;
      setIconImage(cell.firstElementChild as HTMLImageElement, previewAsset(icon, style), visible,
        Math.min(100, Math.max(0, rect.left - bounds.left) * .07));
    }
  }

  function alignRow(icon: Icon, y: number) {
    const cell = cells.get(icon);
    if (!cell) return;
    const bounds = viewport.getBoundingClientRect();
    const rect = cell.getBoundingClientRect();
    viewport.scrollTo(rect.left - bounds.left + rect.width / 2 - bounds.width / 2,
      rect.top - bounds.top + rect.height / 2 - y);
  }

  function imageBounds(icon: Icon) {
    return cells.get(icon)?.querySelector('img')?.getBoundingClientRect();
  }

  function prepareReveal(row: Icon[], centerY: number, activeIcon: Icon) {
    const bounds = viewport.getBoundingClientRect();
    const visible = [...cells].flatMap(([icon, cell]) => {
      const rect = cell.getBoundingClientRect();
      if (rect.right <= bounds.left || rect.left >= bounds.right ||
          rect.bottom <= bounds.top || rect.top >= bounds.bottom) return [];
      const x = rect.left + rect.width / 2 - bounds.left - bounds.width / 2;
      const y = rect.top + rect.height / 2 - bounds.top - centerY;
      const image = cell.querySelector('img')!;
      const art = image.getBoundingClientRect();
      return [{ cell, image, art, x, y, distance: Math.hypot(x, y / .76),
        inRow: row.includes(icon), isActive: icon === activeIcon }];
    });
    const lens = createRefractiveWave(bounds.width, bounds.height, centerY, imageBounds(activeIcon));
    const background = getComputedStyle(viewport).backgroundColor;
    function paint(radius: number, connected: boolean, strength = 0) {
      const context = connected ? lens?.context : undefined;
      if (!connected) viewport.style.removeProperty('background-image');
      if (connected && !lens) {
        const inner = Math.max(0, radius - 100);
        viewport.style.backgroundImage = `radial-gradient(ellipse 100px 76px at 50% ${centerY}px, transparent ${inner}%, rgba(153, 181, 201, ${strength * .22}) ${radius}%, transparent ${radius + 100}%)`;
      }
      if (context) {
        context.globalAlpha = 1;
        context.fillStyle = background;
        context.fillRect(0, 0, bounds.width, bounds.height);
      }
      for (const { cell, image, art, x, y, distance, inRow, isActive } of visible) {
        const passed = radius - distance;
        const arrival = Math.max(0, Math.min(1, (passed + 55) / 190));
        const opacity = inRow ? Number(connected) : arrival * arrival * (3 - 2 * arrival);
        cell.style.opacity = String(opacity);
        if (context && opacity > 0 && image.complete && image.naturalWidth) {
          context.globalAlpha = opacity;
          context.drawImage(image, art.x - bounds.left, art.y - bounds.top, art.width, art.height);
        }
        const swell = Math.exp(-(((passed - 20) / 125) ** 2)) * strength;
        image.style.transform = !context && !isActive && swell > .01
          ? 'translate(' + Math.sign(x) * swell * 16 + 'px, ' + Math.sign(y) * swell * 13 +
            'px) scale(' + (1 + swell * .16) + ', ' + (1 - swell * .1) + ')'
          : '';
      }
      if (!connected) lens?.canvas.remove();
      if (connected && lens) {
        if (lens.paint(radius, strength)) {
          if (!lens.canvas.isConnected) viewport.after(lens.canvas);
        } else {
          lens.canvas.remove();
        }
      }
    }
    paint(-120, false);
    return {
      paint,
      clear() {
        lens?.dispose();
        viewport.style.removeProperty('background-image');
        for (const { cell, image } of visible) {
          cell.style.opacity = '';
          image.style.transform = '';
        }
      },
    };
  }

  return { render, mark, changeStyle, alignRow, imageBounds, prepareReveal };
}
