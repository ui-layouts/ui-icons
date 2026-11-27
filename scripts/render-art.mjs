import { renderClayFlag } from './clay-flag.mjs';
import { prepareSurface, renderSurface } from './material-surfaces.mjs';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';

const size = 256;
const stride = size * 4;
const flagLicense = await readFile(new URL('../node_modules/flag-icons/LICENSE', import.meta.url), 'utf8');
const emojiData = JSON.parse(await readFile(new URL('../node_modules/openmoji/data/openmoji.json', import.meta.url)));
const authors = new Map(emojiData.map(icon => [icon.hexcode, icon.openmoji_author]));
const xml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const styleslug = name => name.toLowerCase().replaceAll(' ', '-');

function svgFrame(source, flag, credit, padded = false) {
  const square = /id="flag-icons-(ch|va)"/.test(source);
  const frame = square ? 'x="45" y="45" width="166" height="166"' : flag ? 'x="18" y="45" width="220" height="166"' : padded ? 'x="12" y="12" width="232" height="232" overflow="visible"' : 'x="0" y="0" width="256" height="256"';
  const nested = source.replace(/^[\s\S]*?<svg\b/, '<svg ' + frame);
  const border = square ? '<rect x="45" y="45" width="166" height="166" fill="none" stroke="#303743" stroke-opacity=".28"/>' : flag && !source.includes('flag-icons-np') ? '<rect x="18" y="45.5" width="220" height="165" fill="none" stroke="#303743" stroke-opacity=".28" stroke-width="1.5"/>' : '';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><metadata>' + xml(credit) + '</metadata>' + nested + border + '</svg>';
}

const outlineDirectory = new URL('../art/outlines/', import.meta.url);
const detailedOutlines = new Set(await readdir(outlineDirectory));

function chunk(type, bytes) {
  const data = Buffer.concat([Buffer.from(type), bytes]);
  const block = Buffer.allocUnsafe(data.length + 8);
  block.writeUInt32BE(bytes.length, 0);
  data.copy(block, 4);
  block.writeUInt32BE(crc32(data), data.length + 4);
  return block;
}
function encode(pixels, credit) {
  const scan = Buffer.allocUnsafe((stride+1)*size);
  for (let y=0; y<size; y++) {
    const offset=y*stride, start=y*(stride+1);
    scan[start]=1;
    for (let x=0; x<stride; x++) scan[start+1+x]=pixels[offset+x]-(x>=4?pixels[offset+x-4]:0);
  }
  const header=Buffer.alloc(13);
  header.writeUInt32BE(size,0); header.writeUInt32BE(size,4);
  header[8]=8; header[9]=6;
  const notice=Buffer.concat([Buffer.from('Attribution\0\0\0\0\0'),Buffer.from(credit)]);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('iTXt',notice),chunk('IDAT',deflateSync(scan,{level:5})),chunk('IEND',Buffer.alloc(0))]);
}

const clamp = v => Math.min(255,Math.max(0,Math.round(v)));
function renderMaterial(original, style) {
  const out=Buffer.alloc(original.length);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const dst=y*stride+x*4;
    const pixelStyle=style==='Pixel art';
    const i=pixelStyle ? (y-y%5+2>255?255:y-y%5+2)*stride+Math.min(255,x-x%5+2)*4 : dst;
    const a=original[i+3]; if(!a) continue;
    let r=original[i],g=original[i+1],b=original[i+2];
    const upper=Math.max(0,y-3)*stride+Math.max(0,x-3)*4;
    const lower=Math.min(255,y+3)*stride+Math.min(255,x+3)*4;
    const value=(index)=>(original[index]+2*original[index+1]+original[index+2])*0.25;
    const relief=(value(lower)-value(upper))*0.27+(original[lower+3]-original[upper+3])*0.22;
    const lum=(r+g*2+b)*0.25;
    let gain=1, light=0;
    switch(style){
      case 'Liquid glass': {
        const glint=Math.max(0,1-Math.abs(y+x*.22-91)/22);
        light=relief*1.5+glint*56+(y<85?11:0);gain=.9;break;
      }
      case 'Anime':
        gain=lum<95?.82:1.06;light=relief>12?17:relief< -12?-16:0;break;
      case 'Risograph': {
        const dot=((x+2*y)%7)<2;
        r=r*.87+30;g=g*.87+15;b=b*.85+26;gain=dot?.83:1;break;
      }
      case 'Cut paper':
        light=relief< -8?-25:relief>8?14:2;break;
      case 'Pixel art':
        r=Math.round(r/12)*12;g=Math.round(g/12)*12;b=Math.round(b/12)*12;break;
      default: throw new Error('Unknown material '+style);
    }
    out[dst]=clamp(r*gain+light);out[dst+1]=clamp(g*gain+light);out[dst+2]=clamp(b*gain+light);out[dst+3]=a;
  }
  return out;
}


// resvg exposes premultiplied color channels. PNG stores straight alpha.
function straightPixels(svg) {
  const rgba = new Resvg(svg).render().pixels;
  for (let i=0; i<rgba.length; i+=4) {
    const alpha=rgba[i+3];
    if (!alpha || alpha===255) continue;
    for (let channel=0; channel<3; channel++) rgba[i+channel]=Math.min(255,Math.round(rgba[i+channel]*255/alpha));
  }
  return rgba;
}

function touchesMargin(pixels) {
  const margin = 5;
  for (let row = 0; row < margin; row++) {
    for (let col = 0; col < size; col++) {
      const far = size - 1 - row;
      if (pixels[row*stride + col*4 + 3] > 24 || pixels[far*stride + col*4 + 3] > 24 ||
          pixels[col*stride + row*4 + 3] > 24 || pixels[col*stride + far*4 + 3] > 24) return true;
    }
  }
  return false;
}

export async function renderArt(root, output, icon, styles) {
  const [kind,key]=icon.art.split(':');
  let source, outline, credit;
  if(kind==='emoji'){
    const dir=join(root,'node_modules/openmoji');
    source=await readFile(join(dir,'color/svg',key+'.svg'),'utf8');
    outline=await readFile(join(dir,'black/svg',key+'.svg'),'utf8');
    credit='OpenMoji ('+(authors.get(key)||'OpenMoji contributors')+'), https://openmoji.org/, CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/. Adapted framing and material treatments.';
  } else if(kind==='flag'){
    source=await readFile(join(root,'node_modules/flag-icons/flags',['ch','va'].includes(key)?'1x1':'4x3',key+'.svg'),'utf8');
    if (key==='us'||key==='um') {
      // Expand the source's SVG markers explicitly for renderers that skip mid-path markers.
      const stars=[];
      for(let row=0;row<9;row++){
        for(let col=0;col<(row%2?5:6);col++){
          stars.push('<path fill="#fff" transform="translate('+(16+(row%2)*30.4+col*60.8)+' '+(11+row*25.85)+')" d="m14 0 9 27L0 10h28L5 27z"/>');
        }
      }
      source=source.replace(/<marker[\s\S]*?<\/marker>\s*<path[^>]*marker-mid[^>]*\/>/,stars.join(''));
    }
    credit='flag-icons, https://github.com/lipis/flag-icons. Adapted framing and material treatments. '+flagLicense;
  } else throw new Error('Unknown artwork source '+icon.art);
  const base=svgFrame(source,kind==='flag',credit);
  let raw=straightPixels(base);
  // Some source drawings extend to the outermost pixels of their nominal viewBox.
  const padded = kind === 'emoji' && touchesMargin(raw);
  if (padded) raw = straightPixels(svgFrame(source, false, credit, true));
  const folder=join(output,'assets',icon.id);
  await mkdir(folder,{recursive:true});
  // Source PNGs are copied to dist by the registry build before this pass.
  const illustrated = new Set(await readdir(join(root,'assets',icon.id)).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  }));
  let surface;
  for(const style of styles){
    if (illustrated.has(styleslug(style)+'.png')) continue;
    const path=join(folder,styleslug(style));
    let pixels;
    if(style==='Black outline'){
      const file = icon.id + '.svg';
      const svg = !padded && detailedOutlines.has(file)
        ? await readFile(new URL(file, outlineDirectory), 'utf8')
        : svgFrame(outline, false, credit, padded);
      await writeFile(path+'.svg',svg);
      pixels=straightPixels(svg);
    } else if (style === 'Clay') {
      if (!icon.categories.includes('Flags')) throw new Error('Missing illustrated Clay asset for ' + icon.id);
      pixels = renderClayFlag(raw);
    } else if (['Blueprint','Embroidery'].includes(style)) {
      if (!surface) {
        const colorLayers = kind==='emoji' ? source.replace(/(<g\s+id="line")/, '$1 display="none"') : source;
        const pigment = colorLayers===source ? raw : straightPixels(svgFrame(colorLayers,false,credit,padded));
        surface = prepareSurface(raw,pigment,kind==='flag');
      }
      pixels=renderSurface(surface,style);
    } else pixels=renderMaterial(raw,style);
    await writeFile(path+'.png',encode(pixels,credit));
  }
}
