const byId = id => document.getElementById(id);
const grid = byId('grid');
const style = byId('style');
const collection = byId('collection');
const search = byId('search');
const styleId = name => name.toLowerCase().replaceAll(' ', '-');
for (const name of styles) style.add(new Option(name));
for (const name of [...new Set(catalog.map(item => item.collection))].sort()) collection.add(new Option(name));
let toastTimer;
function toast(text) {
  clearTimeout(toastTimer);
  byId('status').textContent = text;
  toastTimer = setTimeout(() => { byId('status').textContent = ''; }, 2400);
}
function pngBlob(img) {
  return img.decode().then(() => new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d').drawImage(img, 0, 0);
    canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('PNG export failed')), 'image/png');
  }));
}
async function copyIcon(img, name, filename) {
  try {
    if (!navigator.clipboard?.write || !window.ClipboardItem) throw Error('Clipboard unavailable');
    await navigator.clipboard.write([new ClipboardItem({'image/png': pngBlob(img)})]);
    toast('Copied ' + name + ' as PNG');
  } catch {
    byId('fallbackImage').src = img.src;
    byId('fallbackImage').alt = name;
    byId('fallbackLink').href = img.src;
    byId('fallbackLink').download = filename;
    if (!byId('fallback').open) byId('fallback').showModal();
  }
}
function render() {
  const query = search.value.trim().toLowerCase();
  const matches = catalog.filter(item => (collection.selectedIndex === 0 || item.collection === collection.value) &&
    (item.name + ' ' + item.collection).toLowerCase().includes(query));
  byId('title').textContent = style.value;
  byId('count').textContent = matches.length + (matches.length === 1 ? ' icon' : ' icons');
  const fragment = document.createDocumentFragment();
  for (const item of matches) {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const button = document.createElement('button');
    button.className = 'copy';
    button.setAttribute('aria-label', 'Copy ' + item.name + ' in ' + style.value + ' as PNG');
    const img = new Image();
    img.loading = 'lazy';
    img.alt = '';
    img.src = 'assets/' + item.id + '/' + styleId(style.value) + '.png';
    const filename = item.id + '-' + styleId(style.value) + '.png';
    button.append(img, document.createTextNode(item.name));
    button.onclick = () => copyIcon(img, item.name, filename);
    const link = document.createElement('a');
    link.className = 'download';
    link.textContent = '↓';
    link.href = img.src;
    link.download = filename;
    link.setAttribute('aria-label','Download ' + item.name + ' as PNG');
    tile.append(button, link);
    fragment.append(tile);
  }
  if (!matches.length) fragment.append('No icons match your search.');
  grid.replaceChildren(fragment);
}
search.oninput = render;
style.onchange = collection.onchange = render;
byId('close').onclick = () => byId('fallback').close();
render();
