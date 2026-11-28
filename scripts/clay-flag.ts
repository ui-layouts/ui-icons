import {readFile} from 'node:fs/promises';
import {Resvg} from '@resvg/resvg-js';

const size = 256;
const master = await readFile(new URL('../../art/clay/flag-model.png', import.meta.url));
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><image width="256" height="256" href="data:image/png;base64,' + master.toString('base64') + '"/></svg>';
const model = new Resvg(svg).render().pixels;
const top = new Int16Array(size).fill(size);
const bottom = new Int16Array(size).fill(-1);
const cloth = new Uint8Array(size*size);
let clothLeft = size, clothRight = -1;

// The unprinted clay sculpture uses teal pigment to distinguish its banner from its stand.
for(let p=0;p<cloth.length;p++){
  const i=p*4, alpha=model[i+3];
  if(!alpha) continue;
  for(let k=0;k<3;k++) model[i+k]=Math.min(255,Math.round(model[i+k]*255/alpha));
  const [r,g,b]=model.subarray(i,i+3);
  if(g<=r*1.22+8 || g<b*.93 || b<r*1.18) continue;
  const x=p%size, y=Math.floor(p/size);
  cloth[p]=1;
  if(alpha<96) continue;
  top[x]=Math.min(top[x],y);bottom[x]=Math.max(bottom[x],y);
  clothLeft=Math.min(clothLeft,x);clothRight=Math.max(clothRight,x);
}

function sample(texture: Uint8Array,x: number,y: number) {
  const x0=Math.floor(x),y0=Math.floor(y);
  const rgb=[0,0,0];let alpha=0;
  for(let dy=0;dy<=1;dy++)for(let dx=0;dx<=1;dx++){
    const i=(Math.min(size-1,y0+dy)*size+Math.min(size-1,x0+dx))*4;
    const weight=(dx?x-x0:1-x+x0)*(dy?y-y0:1-y+y0)*texture[i+3]/255;
    alpha+=weight;
    for(let k=0;k<3;k++)rgb[k]+=texture[i+k]*weight;
  }
  if(alpha)for(let k=0;k<3;k++)rgb[k]/=alpha;
  return [...rgb,alpha];
}

export function renderClayFlag(texture: Uint8Array) {
  let left=size,right=0,first=size,last=0;
  for(let p=0;p<size*size;p++)if(texture[p*4+3]>64){
    const x=p%size,y=Math.floor(p/size);
    left=Math.min(left,x);right=Math.max(right,x);first=Math.min(first,y);last=Math.max(last,y);
  }
  // Square flags and the Nepal pennant retain their narrower silhouette.
  const ratio=Math.min(1,(right-left+1)/(last-first+1)/1.45);
  const shift=Math.round((clothRight-clothLeft)*(1-ratio)/2);
  const out=Buffer.alloc(size*size*4);
  const banner = new Uint8Array(size*size);
  for(let p=0;p<size*size;p++){
    const x=p%size,y=Math.floor(p/size),local=x-shift;
    const standPixel=y*size+local;
    if(local>=0 && local<size && model[standPixel*4+3] && !cloth[standPixel]){
      for(let k=0;k<4;k++)out[p*4+k]=model[standPixel*4+k];
    }
    const mx=local<clothLeft?local:Math.round(clothLeft+(local-clothLeft)/ratio);
    if(mx<0 || mx>=size)continue;
    const q=y*size+mx,i=q*4,j=p*4;
    if(!model[i+3])continue;
    if(!cloth[q] || top[mx]>bottom[mx])continue;
    const u=(mx-clothLeft)/(clothRight-clothLeft);
    const v=Math.max(0,Math.min(1,(y-top[mx])/Math.max(1,bottom[mx]-top[mx])));
    const c=sample(texture,left+u*(right-left),first+v*(last-first));
    // Transfer the photograph's continuous diffuse light and rim highlights to the pigment.
    const light=Math.min(1.30,Math.max(.35,(model[i+1]*.7+model[i+2]*.3)/151));
    for(let k=0;k<3;k++)out[j+k]=Math.min(255,(c[k]*.93+[18,15,12][k])*light+Math.max(0,light-1)*36);
    out[j+3]=Math.round(model[i+3]*c[3]);
    banner[p] = 1;
  }
  return { rgba: out, banner };
}
