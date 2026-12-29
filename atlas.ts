import { slug, asset, previewAsset, iconPath, iconMetadata, imageAlt } from './icon-pages';
import { mountSounds } from './gallery-sounds';
import { mountGrid } from './gallery-grid';
import { setIconImage } from './icon-morph';
import { catalog, categories, styles, type Icon, type Style } from './catalog';

function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error("Missing gallery element: " + id);
  return element as T;
}
const groups = ['All categories', ...categories];
const all = catalog;
function shuffled<T>(list: T[]) {
  const order = [...list];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function mixedCarousel(icons: Icon[]) {
  const flags = shuffled(icons.filter(icon => icon.categories.includes('Flags')));
  const others = shuffled(icons.filter(icon => !icon.categories.includes('Flags')));
  if (!flags.length || !others.length) return shuffled(icons);
  const count = Math.max(others.length, 5 * flags.length);
  const mixed = [];
  let nextFlag = 0;
  for (let i = 0; i < count; i++) {
    mixed.push(others[i % others.length]);
    if (Math.floor((i + 1) * flags.length / count) > nextFlag) {
      mixed.push(flags[nextFlag++]);
    }
  }
  return mixed;
}

export function mountGallery(showGroup: (group: string) => void) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const { playCenterTicks, playStyleClick, disposeSounds } = mountSounds(signal);
  const downloads = el<HTMLDetailsElement>('downloadOptions');
  document.addEventListener('click', event => {
    if (event.target instanceof Node && (!downloads.contains(event.target) || event.target instanceof HTMLAnchorElement)) downloads.open = false;
  }, { signal });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && downloads.open) {
      downloads.open = false;
      downloads.querySelector('summary')?.focus();
    }
  }, { signal });
  const mixed = mixedCarousel(all);
  const wrap = (i: number,n: number) => ((i % n) + n) % n;
  let items = mixed, position = 0, style: Style = styles[0];
  const initialId = location.pathname.split('/')[1];
  const initialIndex = mixed.findIndex(icon => icon.id === initialId);
  if (initialIndex >= 0) position = initialIndex;
  const requestedStyle = new URLSearchParams(location.search).get('style');
  style = styles.find(value => slug(value) === requestedStyle) ?? styles[0];
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!;
  const origin = new URL(canonical.href).origin;
  let initialized = false;
  let frame = 0, dragged = false;
  let start: { id: number; x: number; pos: number; lastX: number; time: number; speed: number } | null = null;
  const active = () => items[wrap(Math.round(position),items.length)];
  const gallery = el('iconGallery');
  const gridElement = el('galleryGrid');
  let gridView = false;
  const grid = mountGrid(gridElement, icon => {
    if (active() !== icon) playCenterTicks(1);
    position = items.indexOf(icon);
    details();
  }, signal);
  function moveCarousel(next: number) {
    const crossings = Math.abs(Math.round(next) - Math.round(position));
    position = next;
    if (crossings) playCenterTicks(crossings);
  }
  let groupIndex = 0;
  showGroup(groups[groupIndex]);
  const sprites = Array.from({length:9}, () => {
    const b = document.createElement('button'); b.className='sprite'; b.tabIndex=-1;
    const img=new Image(); img.alt=''; img.draggable=false; b.append(img); el('orbit').append(b);
    b.onclick=()=>{if(!dragged) slide(Number(b.dataset.offset))}; return b;
  });
  const swatches = styles.map(s=>{
    const b=document.createElement('button'); b.className='swatch';
    const img=new Image(); img.alt=''; b.append(img,document.createTextNode(s));
    b.onclick = () => {
      if (style === s) return;
      if (viewFrame) cancelViewTransition();
      style = s;
      void playStyleClick();
      draw(true);
      if (gridView) grid.changeStyle(style);
      details(false);
    };
    el('styles').append(b);
    return b;
  });
  const tracks = document.querySelector<SVGSVGElement>('.tracks')!;
  const trackFill = tracks.querySelector('path[fill]')!;
  const trackEdges = tracks.querySelector('path[stroke]')!;
  const laneClip = tracks.querySelector('rect')!;

  function measureTrack() {
    const { clientWidth: width, clientHeight: height } = el('stage');
    const lane = el('styles').parentElement!.offsetWidth;
    const depth = Math.min(.55 * height, .52 * width);
    const bottom = .92 * height, top = bottom - depth;
    // A narrow screen shows a centered slice of the desktop arc.
    const desktopWidth = Math.max(width, 1.9 * height, 1200);
    const visible = width / desktopWidth;
    const upperRise = .686 * height * visible ** 2, lowerRise = .74 * height * visible ** 2;
    tracks.setAttribute('viewBox', `0 0 ${width} ${height}`);
    laneClip.setAttribute('x', String((width - lane) / 2));
    laneClip.setAttribute('width', String(lane));
    laneClip.setAttribute('height', String(height));
    return { width, height, lane, top, bottom, upperRise, lowerRise, depth };
  }

  let track = measureTrack();
  function drawTrack(flatten = 0) {
    const { width, top, bottom } = track;
    const upperRise = track.upperRise * (1 - flatten);
    const lowerRise = track.lowerRise * (1 - flatten);
    const upper = `M0 ${top - upperRise} Q${width/2} ${top + upperRise} ${width} ${top - upperRise}`;
    const lower = `M0 ${bottom - lowerRise} Q${width/2} ${bottom + lowerRise} ${width} ${bottom - lowerRise}`;
    trackFill.setAttribute('d', upper + ` L${width} ${bottom - lowerRise} Q${width/2} ${bottom + lowerRise} 0 ${bottom - lowerRise} Z`);
    trackEdges.setAttribute('d', upper + ' ' + lower);
  }

  let landingBounds: Map<Icon, DOMRect> | undefined;
  function draw(morph = false, flatten = 0, align = 0){
    if (gridView && !landingBounds) return;
    const { width, lane, top, bottom, upperRise, lowerRise, depth } = track;
    const halfLane = lane / 2, gap = Math.max(5, width * .008);
    const baseSize = Math.min(lane - 2 * gap, depth * .98);
    sprites.forEach((b,i)=>{
      // Keep the same DOM image under the pointer as the nearest index changes.
      const center=Math.round(position);
      const index=center+wrap(i-center+4,sprites.length)-4;
      const offset=index-center, delta=index-position, distance=Math.abs(delta);
      const item=items[wrap(index,items.length)];
      const first=halfLane+gap+baseSize/(2*1.48);
      const x=Math.sign(delta)*first*(-Math.expm1(-.43*distance))/(-Math.expm1(-.43));
      const offsetRatio = 2 * x / width;
      const upper = top - upperRise * offsetRatio ** 2 * (1 - flatten);
      const lower = bottom - lowerRise * offsetRatio ** 2 * (1 - flatten);
      const slope = -2 * (upperRise + lowerRise) * offsetRatio / width;
      const thickness = (bottom - top - (lowerRise - upperRise) * offsetRatio ** 2) / Math.hypot(1, slope);
      const size=Math.min(baseSize/(1+.48*distance),thickness*.96);
      b.hidden=offset < -Math.floor((items.length-1)/2) || offset > Math.floor(items.length/2);
      const landing = landingBounds?.get(item);
      const centerY = (upper + lower) / 2;
      const targetX = landing ? landing.x + landing.width / 2 : width / 2 + x;
      const targetY = landing ? landing.y + landing.height / 2 : centerY;
      b.style.left = (width / 2 + x) * (1 - align) + targetX * align + 'px';
      b.style.top = centerY * (1 - align) + targetY * align + 'px';
      b.style.setProperty('--size', size * (1 - align) + (landing?.width ?? size) * align + 'px');
      b.dataset.offset = String(offset);
      b.setAttribute('aria-label',item.name);
      const img=b.querySelector('img')!, url=previewAsset(item,style);
      img.alt = offset === 0 ? imageAlt(item, style) : '';
      if (!b.hidden) setIconImage(img, url, morph, Math.abs(offset) * 28);
    });

  }
  function details(reveal = true){
    const item=active(), filename=item.id+'-'+slug(style)+'.png';
    if (gridView) grid.mark(item, reveal);
    if (initialized || initialIndex >= 0) {
      const path = iconPath(item, style);
      if (location.pathname + location.search !== path) history.replaceState(history.state, '', path);
      const meta = iconMetadata(item, origin);
      document.title = meta.title;
      canonical.href = meta.url;
      document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = meta.description;
      for (const key of ['title','description','image','url'] as const) {
        document.querySelector<HTMLMetaElement>('meta[property="og:' + key + '"]')!.content = meta[key];
      }
      document.querySelector('script[type="application/ld+json"]')!.textContent = JSON.stringify(meta.schema);
    }
    el('title').classList.toggle('long-name', item.name.length > 22);
    el('title').textContent=item.name;el<HTMLAnchorElement>('download').href=asset(item,style);el<HTMLAnchorElement>('download').download=filename;
    const svgDownload = el<HTMLAnchorElement>('downloadSvg');
    svgDownload.href = asset(item,style).replace(/\.png$/, '.svg');
    svgDownload.download = filename.replace(/\.png$/, '.svg');
    swatches.forEach((b,i)=>{const url=previewAsset(item,styles[i]);if(b.querySelector('img')!.getAttribute('src')!==url)b.querySelector('img')!.src=url;b.setAttribute('aria-pressed',String(styles[i]===style));b.style.marginTop=Math.max(0,9-Math.abs(i-4)*2)+'px'});
    const index=groupIndex;
    el('priorGroup').title='Previous collection: '+groups[wrap(index-1,groups.length)];
    el('nextGroup').title='Next collection: '+groups[wrap(index+1,groups.length)];
    const registry = new URL('/r/', document.baseURI).href;
    const name = item.id + '-' + slug(style);
    el('searchCommand').textContent = 'npx shadcn@latest search "' + registry + 'registry.json" -q "' + item.id + '"';
    el('command').textContent = 'npx shadcn@latest add "' + registry + name + '.json"';
    el('cliInfo').textContent = 'Install public/icons/' + name + '.svg';

  }
  function settle(target: number){
    cancelAnimationFrame(frame);
    const from=position, t0=performance.now();
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:210+Math.min(1,Math.abs(target-from))*100;
    function tick(now: number){
      const progress=duration?Math.min(1,(now-t0)/duration):1;
      moveCarousel(target+(from-target)*(1-progress)**3);
      draw();
      if(progress<1) frame=requestAnimationFrame(tick); else details();
    }
    tick(t0);
  }
  function slide(by: number){
    if (items.length < 2 || viewFrame) return;
    if (gridView) {
      moveCarousel(Math.round(position) + by);
      details();
    } else settle(Math.round(position) + by);
  }
  function chooseGroup(index: number, sound = true){
    if (viewFrame) cancelViewTransition();
    const previous = active();
    clearTimeout(wheelTimer);cancelAnimationFrame(frame);groupIndex=wrap(index,groups.length);showGroup(groups[groupIndex]);
    items=groupIndex?all.filter(i=>i.categories.includes(groups[groupIndex])):mixed;
    if (['Flags', 'Countries'].includes(groups[groupIndex])) items.sort((a,b)=>a.name.localeCompare(b.name,'en'));
    position=0;
    if (gridView) grid.render(items, style);
    if (sound && active() !== previous) playCenterTicks(1);
    draw();details();
  }
  el('priorGroup').onclick=()=>chooseGroup(groupIndex-1);
  el('nextGroup').onclick=()=>chooseGroup(groupIndex+1);
  el('prev').onclick=()=>slide(-1);el('next').onclick=()=>slide(1);
  const stage=el('stage');
  const styleWindow = el('styles').parentElement!;
  const controls = styleWindow.parentElement!;
  const viewButtons = el('gridView').parentElement!;
  const footer = viewButtons.parentElement!;
  function setView(showGrid: boolean, prepared = false) {
    if (gridView === showGrid) return;
    clearTimeout(wheelTimer);
    cancelAnimationFrame(frame);
    position = Math.round(position);
    gridView = showGrid;
    gallery.classList.toggle('show-gallery-grid', showGrid);
    stage.hidden = showGrid;
    gridElement.hidden = !showGrid;
    el('curveView').setAttribute('aria-pressed', String(!showGrid));
    el('gridView').setAttribute('aria-pressed', String(showGrid));
    if (showGrid) {
      footer.insertBefore(styleWindow, viewButtons);
      if (!prepared) grid.render(items, style);
    } else {
      controls.append(styleWindow);
      track = measureTrack();
      drawTrack();
      draw();
    }
    details(!prepared);
  }
  const transitionControls = Array.from(gallery.querySelectorAll<HTMLElement>(
    ':scope > header, :scope > .selection, :scope > .controls, :scope > .gallery-footer',
  ));
  let controlAnimations: Animation[] = [];
  function hideViewControls() {
    controlAnimations.forEach(animation => animation.cancel());
    controlAnimations = transitionControls.map(control => control.animate([
      { opacity: 1, filter: 'blur(0px)', translate: '0 0' },
      { opacity: 0, filter: 'blur(10px)', translate: control.tagName === 'HEADER' ? '0 -36px' : '0 48px' },
    ], { duration: 380, easing: 'cubic-bezier(.22, .7, .26, 1)', fill: 'both' }));
  }
  function showViewControls() {
    const returning = controlAnimations;
    returning.forEach(animation => animation.reverse());
    void Promise.allSettled(returning.map(animation => animation.finished)).then(() => {
      if (controlAnimations !== returning) return;
      returning.forEach(animation => animation.cancel());
      controlAnimations = [];
    });
  }
  let restoreViewFocus = false;
  let viewFrame = 0;
  let reveal: ReturnType<typeof grid.prepareReveal> | undefined;
  function cancelViewTransition() {
    cancelAnimationFrame(viewFrame);
    viewFrame = 0;
    tracks.style.opacity = '';
    stage.style.opacity = '';
    stage.inert = false;
    stage.style.height = '';
    gridElement.inert = false;
    gridElement.hidden = !gridView;
    gallery.classList.remove('connecting-gallery', 'connecting-gallery-ready');
    showViewControls();
    transitionControls.forEach(control => { control.inert = false; });
    if (restoreViewFocus) {
      el(gridView ? 'gridView' : 'curveView').focus({ preventScroll: true });
      restoreViewFocus = false;
    }
    reveal?.clear();
    reveal = undefined;
    landingBounds = undefined;
    stage.hidden = gridView;
    if (!gridView) track = measureTrack();
    drawTrack();
    draw();
  }

  function animateToView(showGrid: boolean) {
    if (gridView === showGrid || viewFrame) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setView(showGrid);
      return;
    }
    clearTimeout(wheelTimer);
    cancelAnimationFrame(frame);
    start = null;
    position = Math.round(position);

    // Measure the Curve layout before pinning it above the Drag canvas.
    if (!showGrid) {
      gridElement.hidden = true;
      stage.hidden = false;
      gallery.classList.remove('show-gallery-grid');
      controls.append(styleWindow);
      track = measureTrack();
      gallery.classList.add('show-gallery-grid');
      footer.insertBefore(styleWindow, viewButtons);
    }
    stage.inert = true;
    const ease = (time: number) => {
      const t = Math.min(1, Math.max(0, time));
      return t * t * (3 - 2 * t);
    };
    const left = Math.min(4, Math.floor((items.length - 1) / 2));
    const right = Math.min(4, Math.floor(items.length / 2));
    const row = Array.from({ length: left + right + 1 }, (_, index) =>
      items[wrap(position + index - left, items.length)]);
    const centerY = Math.round(track.height * .65);
    stage.style.height = track.height + 'px';
    restoreViewFocus = document.activeElement === el(showGrid ? 'gridView' : 'curveView');
    downloads.open = false;
    if (!searchBox.hidden) closeSearch(false);
    gallery.classList.add('connecting-gallery');
    transitionControls.forEach(control => { control.inert = true; });
    hideViewControls();
    gridElement.hidden = false;
    gridElement.inert = true;
    grid.render(items, style, row);
    grid.alignRow(active(), centerY);
    if (!showGrid) grid.mark(active(), false);
    const stageBounds = stage.getBoundingClientRect();
    const actualCenter = grid.imageBounds(active());
    const originY = actualCenter ? actualCenter.top + actualCenter.height / 2 - stageBounds.top : centerY;
    landingBounds = new Map();
    for (const icon of row) {
      const rect = grid.imageBounds(icon);
      if (rect) landingBounds.set(icon, new DOMRect(rect.x - stageBounds.left, rect.y - stageBounds.top, rect.width, rect.height));
    }
    reveal = grid.prepareReveal(row, originY, active());
    const flattenDuration = 740;
    const resizeStart = flattenDuration + 110;
    const resizeDuration = 690;
    const contact = resizeStart + resizeDuration;
    const rippleDuration = 2650;
    const duration = contact + rippleDuration;
    const began = performance.now();
    function animateView(now: number) {
      const time = Math.min(duration, now - began);
      const elapsed = showGrid ? time : duration - time;
      const onGrid = elapsed >= contact;
      gallery.classList.toggle('connecting-gallery-ready', onGrid);
      if (onGrid) {
        const progress = (elapsed - contact) / rippleDuration;
        const reach = Math.hypot(gallery.clientWidth / 2, Math.max(originY, gallery.clientHeight - originY) / .76) + 260;
        reveal?.paint(reach * progress ** 1.18, true, Math.min(1, progress * 12) * (1 - progress ** 4));
      } else {
        if (!showGrid) reveal?.paint(-120, false);
        const flatten = ease(elapsed / flattenDuration);
        const align = ease((elapsed - resizeStart) / resizeDuration);
        drawTrack(flatten);
        tracks.style.opacity = String(1 - ease((elapsed - resizeStart) / resizeDuration));
        draw(false, flatten, align);
      }
      if (time < duration) {
        viewFrame = requestAnimationFrame(animateView);
      } else {
        setView(showGrid, showGrid);
        cancelViewTransition();
      }
    }
    animateView(began);
  }
  el('curveView').onclick = () => animateToView(false);
  el('gridView').onclick = () => animateToView(true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && viewFrame) cancelViewTransition();
  }, { signal });
  stage.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();slide(e.key==='ArrowRight'?1:-1)}};
  function pixelsPerIcon(){return Math.max(86,stage.clientWidth*(stage.clientWidth<=650?.38:.22))}
  function queueDraw(){cancelAnimationFrame(frame);frame=requestAnimationFrame(() => draw())}
  stage.onpointerdown=e=>{
    if(items.length<2||e.button!==0||start)return;
    clearTimeout(wheelTimer);cancelAnimationFrame(frame); dragged=false;
    start={id:e.pointerId,x:e.clientX,pos:position,lastX:e.clientX,time:e.timeStamp,speed:0};
    if (e.target instanceof Element) e.target.setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x;
    if(!dragged && Math.abs(dx)<4)return;
    dragged=true;
    const dt=Math.max(1,e.timeStamp-start.time);
    const velocity=(e.clientX-start.lastX)/dt;
    const weight=1-Math.exp(-dt/32);
    start.speed+=(velocity-start.speed)*weight;
    start.lastX=e.clientX;start.time=e.timeStamp;
    moveCarousel(start.pos-dx/pixelsPerIcon());
    queueDraw();
  };
  function release(e: PointerEvent){
    if(!start||start.id!==e.pointerId)return;
    if(dragged){
      const speed=e.type==='pointerup'&&e.timeStamp-start.time<80?start.speed:0;
      const travel=Math.max(-1.25,Math.min(1.25,-speed*115/pixelsPerIcon()));
      settle(Math.round(position+travel));
    }
    start=null;
  }
  stage.onpointerup=release;stage.onpointercancel=release;
  let wheelTimer = 0;
  stage.addEventListener('wheel',e=>{
    if(items.length<2||e.ctrlKey||start||viewFrame)return;
    e.preventDefault();cancelAnimationFrame(frame);clearTimeout(wheelTimer);
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    const unit=e.deltaMode===1?16:e.deltaMode===2?stage.clientWidth:1;
    moveCarousel(position + delta*unit/pixelsPerIcon());queueDraw();
    wheelTimer=window.setTimeout(()=>settle(Math.round(position)),120);
  },{passive:false,signal});
  const copyButton = el('copy');
  const copyStatus = el('status');
  let copyReset = 0;
  let copyAttempt = 0;
  function clearCopyFeedback() {
    clearTimeout(copyReset);
    copyButton.classList.remove('copied');
    copyStatus.textContent = '';
    copyStatus.classList.remove('copy-error');
  }
  copyButton.onclick = async () => {
    const attempt = ++copyAttempt;
    clearCopyFeedback();
    try {
      const blob = fetch(el<HTMLAnchorElement>('download').href).then(response => {
        if (!response.ok) throw new Error('Image unavailable');
        return response.blob();
      });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      if (attempt !== copyAttempt) return;
      copyButton.classList.add('copied');
      copyStatus.textContent = 'PNG copied';
      copyReset = window.setTimeout(clearCopyFeedback, 1600);
    } catch {
      if (attempt !== copyAttempt) return;
      copyStatus.classList.add('copy-error');
      copyStatus.textContent = 'Copy unavailable. Use Download PNG.';
      copyReset = window.setTimeout(clearCopyFeedback, 3500);
    }
  };
  el('cli').onclick=()=>el<HTMLDialogElement>('cliDialog').showModal();
  for (const [button, code] of [['copyCommand', 'command'], ['copySearch', 'searchCommand']]) {
    el(button).onclick = async () => {
      try {
        await navigator.clipboard.writeText(el(code).textContent ?? '');
        el<HTMLDialogElement>('cliDialog').close();
        clearCopyFeedback();
        copyStatus.textContent = 'CLI command copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(el(code));
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
      }
    };
  }
  const query = el<HTMLInputElement>('query');
  const searchBox = el('inlineSearch');
  let matches: Icon[] = [], highlighted = -1;

  function closeSearch(restoreFocus = true) {
    searchBox.hidden = true;
    el('actions').hidden = false;
    query.setAttribute('aria-expanded', 'false');
    query.removeAttribute('aria-activedescendant');
    if (restoreFocus) el('find').focus();
  }
  function pickMatch(item: Icon) {
    if (viewFrame) cancelViewTransition();
    const previous = active();
    if (!items.includes(item)) chooseGroup(0, false);
    position = items.indexOf(item);
    if (item !== previous) playCenterTicks(1);
    draw();
    details();
    closeSearch();
  }
  function highlight(index: number) {
    highlighted = index;
    Array.from(el('results').children).forEach((row, i) => {
      row.setAttribute('aria-selected', String(i === index));
      if (i === index) {
        query.setAttribute('aria-activedescendant', row.id);
        row.scrollIntoView({block:'nearest'});
      }
    });
  }
  const searchable = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const countryAliases: Record<string, string> = { PS:'Palestine', TL:'East Timor', MO:'Macau', SZ:'Swaziland', CD:'DR Congo DRC', CG:'Congo Republic', US:'USA America United States of America', GB:'UK Britain Great Britain', AE:'UAE', KR:'Republic of Korea', KP:'DPRK', TR:'Turkey Türkiye', CI:"Ivory Coast Côte d’Ivoire", CZ:'Czech Republic Czechia', VA:'Vatican City Holy See', MM:'Burma Myanmar' };
  const searchText = new Map(all.map(item => {
    const terms = [
      item.name, item.id, item.collection, ...item.categories,
      ...(item.searchAliases ?? []), item.region, item.alpha3,
      ...(item.countryNames ?? []), item.region && countryAliases[item.region],
    ];
    return [item, searchable(terms.filter(Boolean).join(' '))] as const;
  }));
  function suggestions() {
    const term = searchable(query.value.trim());
    matches = all.filter(item => searchText.get(item)?.includes(term));
    const code = term === 'uk' ? 'gb' : term;
    const exactRegion = /^[a-z]{2,3}$/.test(code)
      ? all.find(item => item.region?.toLowerCase() === code || item.alpha3?.toLowerCase() === code)
      : null;
    const exactMatch = exactRegion ?? matches.find(item => item.id === term || searchable(item.name) === term);
    if (exactMatch) matches = [exactMatch, ...matches.filter(item => item !== exactMatch)];
    highlighted = -1;
    query.removeAttribute('aria-activedescendant');
    el('empty').hidden = matches.length > 0;
    el('results').replaceChildren(...matches.map((item,i) => {
      const row = document.createElement('div');
      row.id = 'match-' + i;
      row.setAttribute('role','option');
      row.setAttribute('aria-selected','false');
      const name = document.createElement('span'), category = document.createElement('small');
      name.textContent = item.name;
      category.textContent = item.categories[0];
      row.append(name, category);
      row.onmousedown = e => e.preventDefault();
      row.onclick = () => pickMatch(item);
      return row;
    }));
    el('results').scrollTop = 0;
  }
  el('find').onclick = () => {
    el('actions').hidden = true;
    searchBox.hidden = false;
    query.value = '';
    suggestions();
    query.setAttribute('aria-expanded','true');
    query.focus();
  };
  el('dismiss').onclick = () => closeSearch();
  query.oninput = suggestions;
  query.onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
    if (!matches.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      highlight(highlighted < 0 ? (e.key === 'ArrowDown' ? 0 : matches.length-1) :
        wrap(highlighted + (e.key === 'ArrowDown' ? 1 : -1),matches.length));
    }
    if (e.key === 'Enter') { e.preventDefault(); pickMatch(matches[Math.max(0,highlighted)]); }
  };
  document.addEventListener('pointerdown', e => {
    if (!searchBox.hidden && e.target instanceof Node && !searchBox.contains(e.target)) closeSearch(false);
  }, {signal});
  searchBox.addEventListener('focusout', e => {
    if (!searchBox.hidden && e.relatedTarget instanceof Node && !searchBox.contains(e.relatedTarget)) closeSearch(false);
  }, {signal});
  const stageObserver = new ResizeObserver(() => {
    if (gridView) return;
    track = measureTrack();
    if (viewFrame) return;
    drawTrack();
    draw();
  });
  stageObserver.observe(stage);
  drawTrack();
  draw();details();
  initialized = true;
  const initialImage = document.querySelector<HTMLElement>('.initial-icon');
  if (initialImage) initialImage.hidden = true;

  const styleStrip = el('styles');
  function updateStyleEdges() {
    const remaining = styleStrip.scrollWidth - styleStrip.clientWidth - styleStrip.scrollLeft;
    styleStrip.parentElement?.classList.toggle('fade-left', styleStrip.scrollLeft > 1);
    styleStrip.parentElement?.classList.toggle('fade-right', remaining > 1);
  }
  styleStrip.addEventListener('scroll', updateStyleEdges, { passive: true, signal });
  const stripObserver = new ResizeObserver(updateStyleEdges);
  stripObserver.observe(styleStrip);
  updateStyleEdges();
  styleStrip.addEventListener('wheel', event => {
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? styleStrip.clientWidth : 1;
    const offset = Math.min(styleStrip.scrollWidth - styleStrip.clientWidth,
      Math.max(0, styleStrip.scrollLeft + event.deltaY * unit));
    if (offset !== styleStrip.scrollLeft) {
      event.preventDefault();
      styleStrip.scrollLeft = offset;
    }
  }, { passive: false, signal });
  return { chooseGroup, dispose() {
    listeners.abort();
    disposeSounds();
    stageObserver.disconnect();
    stripObserver.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(wheelTimer);
    clearTimeout(copyReset);
    copyAttempt++;
    if (viewFrame) cancelViewTransition();
    controlAnimations.forEach(animation => animation.cancel());
    controlAnimations = [];
    setView(false);
    gridElement.firstElementChild?.replaceChildren();
    el('curveView').onclick = null;
    el('gridView').onclick = null;
    sprites.forEach(sprite => sprite.remove());
    swatches.forEach(swatch => swatch.remove());
    if (initialImage) initialImage.hidden = false;
  } };
}
