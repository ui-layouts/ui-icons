// Surface distance in pixels drives bevels, piping and inset drafting lines.
const size = 256;
const area = size * size;
const diagonal = Math.SQRT2;
const clamp = value => Math.max(0, Math.min(255, Math.round(value)));

function distanceField(seed) {
  const d = new Float32Array(area);
  for (let p = 0; p < area; p++) d[p] = seed[p] ? 0 : 512;
  for (let y = 1; y < size; y++) {
    for (let x = 1; x < size - 1; x++) {
      const p = y * size + x;
      d[p] = Math.min(d[p], d[p-1]+1, d[p-size]+1, d[p-size-1]+diagonal, d[p-size+1]+diagonal);
    }
  }
  for (let y = size - 2; y > 0; y--) {
    for (let x = size - 2; x > 0; x--) {
      const p = y * size + x;
      d[p] = Math.min(d[p], d[p+1]+1, d[p+size]+1, d[p+size+1]+diagonal, d[p+size-1]+diagonal);
    }
  }
  return d;
}

function patchColors(rgba, pigment, flag) {
  const pixels = Buffer.from(pigment);
  if (flag) return pixels;
  // Carry neighboring pigment across the black contour of the base glyph.
  const assigned = new Uint8Array(area);
  const queue = new Int32Array(area);
  let tail = 0;
  for (let p = 0; p < area; p++) {
    const i = p*4;
    if (pigment[i+3] > 64) {
      assigned[p] = 1;
      queue[tail++] = p;
    }
  }
  for (let head = 0; head < tail; head++) {
    const p = queue[head];
    for (const q of [p-1,p+1,p-size,p+size]) {
      if (q < 0 || q >= area || assigned[q] || !rgba[q*4+3]) continue;
      assigned[q] = 1;
      queue[tail++] = q;
      for (let k=0;k<3;k++) pixels[q*4+k] = pixels[p*4+k];
    }
  }
  for(let p=0;p<area;p++){
    if(!assigned[p] && rgba[p*4+3]){
      pixels[p*4]=53;pixels[p*4+1]=74;pixels[p*4+2]=103;
    }
  }
  return pixels;
}

export function prepareSurface(raw, pigment, flag) {
  const colors = patchColors(raw,pigment,flag);
  const outside = new Uint8Array(area);
  const seams = new Uint8Array(area);
  for (let p=0;p<area;p++) {
    const i=p*4;
    outside[p] = raw[i+3]<100;
    if (outside[p]) continue;
    for (const q of [p-1,p-size]) {
      if(q<0 || raw[q*4+3]<100) continue;
      const j=q*4;
      const delta=Math.max(Math.abs(colors[i]-colors[j]),Math.abs(colors[i+1]-colors[j+1]),Math.abs(colors[i+2]-colors[j+2]));
      const inkHere = Math.max(raw[i],raw[i+1],raw[i+2]) < 46;
      const inkThere = Math.max(raw[j],raw[j+1],raw[j+2]) < 46;
      if(delta>36 || (!flag && inkHere!==inkThere)) seams[p]=1;
    }
  }
  const rim=distanceField(outside), seam=distanceField(seams), depth=new Float32Array(area);
  for(let p=0;p<area;p++){
    if(outside[p]) continue;
    // Separate rounded lobes at the silhouette and at individual overlapping parts.
    depth[p]=13*Math.sqrt(1-Math.exp(-rim[p]/13))+6*Math.sqrt(1-Math.exp(-seam[p]/8));
  }
  return {raw,colors,rim,seam,depth,flag};
}

const threadPalette = [
  [28,46,70],[46,86,134],[57,115,156],[82,120,93],[114,139,96],
  [179,69,39],[194,91,45],[214,138,56],[232,183,100],[239,213,158],
  [129,75,85],[145,96,131],[123,109,99],[193,171,145]
];
function yarnColor(r,g,b) {
  let best=Infinity, nearest;
  for(const col of threadPalette){
    const error=(r-col[0])**2*.32+(g-col[1])**2*.48+(b-col[2])**2*.2;
    if(error<best){best=error;nearest=col}
  }
  return nearest;
}

export function renderSurface(surface, style) {
  const {raw,colors,rim,seam,depth,flag}=surface;
  const out=Buffer.alloc(raw.length);
  const yarns=new Map();
  for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
    // Shallow oblique projection exposes the right and bottom edges of the model.
    const waveOffset=flag ? 4.5*Math.sin((x-128)*.032) : 0;
    const sy=Math.round(128+(y-128-waveOffset)/.96);
    const sx=Math.round(128+(x-128-(sy-128)*.048)/.96);
    if(sx<8||sx>=size-1||sy<8||sy>=size-1)continue;
    let p=sy*size+sx;
    let side=0;
    const extrusion = style==='Clay'?6:style==='Blueprint'?4:2;
    while(!raw[p*4+3] && side<extrusion){side++;p-=size+(side%2)}
    const i=p*4,alpha=raw[i+3];if(!alpha)continue;
    const o=(y*size+x)*4;
    let r=colors[i],g=colors[i+1],b=colors[i+2];
    const border=rim[p],part=seam[p];
    const dx=(depth[p+1]-depth[p-1])*.5,dy=(depth[p+size]-depth[p-size])*.5;
    const light=(dx*.48+dy*.65+.8)/Math.hypot(dx,dy,1);
    const grain=((x*17+y*73+x*y*31)%97)/97-.5;
    if(style==='Clay'){
      const ink=Math.max(raw[i],raw[i+1],raw[i+2])<32 && !flag;
      const innerInk=ink && border>7;
      const shade=.79+.33*light-.002*(sy-128)-(side?.17+side*.013:0)-(innerInk?.16:0);
      const bounce=8+grain*3;
      const wave=flag?1+.09*Math.sin(sx*.034+sy*.013):1;
      r=(r*.90+21)*shade*wave+bounce;g=(g*.90+18)*shade*wave+bounce;b=(b*.9+16)*shade*wave+bounce;
    } else if(style==='Blueprint'){
      const near=Math.min(Math.abs(border-2.2),part);
      const line=Math.max(0,Math.min(1,1.9-near));
      const inset=Math.abs(border-5.8);
      const dash=(sx+sy*1.31)%12<7;
      const construction=dash?Math.max(0,.8-inset)*.8:0;
      const amount=Math.max(line,construction,side===extrusion?.94:0);
      const face=(r*.25+g*.5+b*.25)/255;
      r=4+face*3+amount*208;g=24+face*11+amount*191;b=42+face*14+amount*178;
    } else {
      const key=(r>>3)*1024+(g>>3)*32+(b>>3);
      let yarn=yarns.get(key);
      if(!yarn){yarn=flag ? [r*.88+16,g*.88+12,b*.88+10] : yarnColor(r,g,b);yarns.set(key,yarn)}
      const selvedge=Math.min(border,part)<2.8;
      const angle=((key%7)-3)*.19+.8;
      const along=sx*Math.cos(angle)+sy*Math.sin(angle);
      const across=-sx*Math.sin(angle)+sy*Math.cos(angle);
      const twist=selvedge?(sx+sy)*1.57:across*1.83;
      const strand=Math.cos(twist);
      const end=Math.cos(along*.65+Math.floor(across/3.5)*1.7);
      const value=.87+.23*strand+.08*Math.cos(twist*2+.4)+.09*end+.075*light+grain*.04-(side?.18:0);
      [r,g,b]=yarn.map(c=>c*value+(selvedge?13:3));
    }
    out[o]=clamp(r);out[o+1]=clamp(g);out[o+2]=clamp(b);out[o+3]=alpha;
  }
  return out;
}
