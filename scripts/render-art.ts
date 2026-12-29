import type { Icon, Style } from '../catalog.js';
import { renderClayFlag } from './clay-flag.js';
import { analyzeShape, outlineSVG, renderStyle } from './shape-materials.js';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';

const size = 256;
const stride = size * 4;
const flagLicense = await readFile(new URL('../../node_modules/flag-icons/LICENSE', import.meta.url), 'utf8');
const emojiData: { hexcode: string; openmoji_author: string }[] = JSON.parse(await readFile(new URL('../../node_modules/openmoji/data/openmoji.json', import.meta.url), 'utf8'));
const authors = new Map(emojiData.map(icon => [icon.hexcode, icon.openmoji_author]));
const xml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const styleslug = (name: Style) => name.toLowerCase().replaceAll(' ', '-');

function svgFrame(source: string, flag: boolean, credit: string, padded = false) {
  const square = /id="flag-icons-(ch|va)"/.test(source);
  const frame = square ? 'x="45" y="45" width="166" height="166"' : flag ? 'x="18" y="45" width="220" height="166"' : padded ? 'x="12" y="12" width="232" height="232" overflow="visible"' : 'x="0" y="0" width="256" height="256"';
  const nested = source.replace(/^[\s\S]*?<svg\b/, '<svg ' + frame);
  const border = square ? '<rect x="45" y="45" width="166" height="166" fill="none" stroke="#303743" stroke-opacity=".28"/>' : flag && !source.includes('flag-icons-np') ? '<rect x="18" y="45.5" width="220" height="165" fill="none" stroke="#303743" stroke-opacity=".28" stroke-width="1.5"/>' : '';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><metadata>' + xml(credit) + '</metadata>' + nested + border + '</svg>';
}

function chunk(type: string, bytes: Uint8Array) {
  const data = Buffer.concat([Buffer.from(type), bytes]);
  const block = Buffer.allocUnsafe(data.length + 8);
  block.writeUInt32BE(bytes.length, 0);
  data.copy(block, 4);
  block.writeUInt32BE(crc32(data), data.length + 4);
  return block;
}
function encode(pixels: Uint8Array, credit: string) {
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

// resvg exposes premultiplied color channels. PNG stores straight alpha.
function straightPixels(svg: string) {
  const rgba = new Resvg(svg).render().pixels;
  for (let i=0; i<rgba.length; i+=4) {
    const alpha=rgba[i+3];
    if (!alpha || alpha===255) continue;
    for (let channel=0; channel<3; channel++) rgba[i+channel]=Math.min(255,Math.round(rgba[i+channel]*255/alpha));
  }
  return rgba;
}

function touchesMargin(pixels: Uint8Array) {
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

async function flagArtwork(root: string, icon: Icon) {
  if (!icon.art) throw new Error('Missing artwork source for ' + icon.id);
  const [kind,key]=icon.art.split(':');
  let source, credit;
  if(kind==='emoji'){
    const dir=join(root,'node_modules/openmoji');
    source=await readFile(join(dir,'color/svg',key+'.svg'),'utf8');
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
  return { ...renderClayFlag(raw), credit };
}

export async function renderArt(root: string, output: string, icon: Icon, styles: readonly Style[]) {
  const folder=join(output,'assets',icon.id);
  await mkdir(folder,{recursive:true});
  const files=new Set(await readdir(join(root,'assets',icon.id)).catch(error=>{
    if(error.code==='ENOENT')return [];
    throw error;
  }));
  const geographic=icon.categories.includes('Flags');
  let banner: Uint8Array | undefined;
  let rgba,credit=icon.artCredit ?? 'Emoji Atlas. Material study from the original Clay illustration.';
  if(files.has('clay.png')){
    const png=await readFile(join(root,'assets',icon.id,'clay.png'));
    rgba=straightPixels('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><image width="256" height="256" href="data:image/png;base64,'+png.toString('base64')+'"/></svg>');
    if(icon.id==='bangladesh-flag')credit='flag-icons. '+flagLicense;
  } else {
    if(!geographic)throw new Error('Missing Clay illustration for '+icon.id);
    ({rgba,banner,credit}=await flagArtwork(root, icon));
    await writeFile(join(folder,'clay.png'),encode(rgba,credit));
  }
  const shape=analyzeShape(rgba);
  for(const style of styles){
    if(style==='Clay')continue;
    if (!geographic && files.has(styleslug(style)+'.png')) continue;
    const path=join(folder,styleslug(style));
    let pixels;
    if(style==='Black outline'){
      const svg=outlineSVG(shape,xml(credit));
      await writeFile(path+'.svg',svg);
      pixels=straightPixels(svg);
    } else pixels=renderStyle(shape,style,geographic,banner);
    await writeFile(path+'.png',encode(pixels,credit));
  }
}
