import type { Style } from '../catalog.js';
type Shape = ReturnType<typeof analyzeShape>;

// Build the color regions, relief and editable contours from the approved Clay pose.
const size = 256;
const area = size * size;
const clamp = (v: number, low=0, high=1) => Math.min(high, Math.max(low, v));
const mix = (a: number,b: number,t: number) => a + (b-a)*t;
const luma = (r: number,g: number,b: number) => .27*r+.56*g+.17*b;

function pigment(r: number,g: number,b: number) {
  const high=Math.max(r,g,b), low=Math.min(r,g,b), chroma=high-low;
  if(high<47) return 0;
  if(chroma<Math.max(15,high*.13)) return high<100?1:high<178?2:3;
  const hue=(high===r?(g-b)/chroma:high===g?2+(b-r)/chroma:4+(r-g)/chroma)+6;
  return 4+Math.floor((hue*60+12)%360/30);
}

// Smooth the modeled surface before computing optical normals. This keeps fine pigment
// boundaries available to the ink and thread passes without etching every one into glass.
function blur(field: Float32Array, radius: number){
  const tmp=new Float32Array(area),out=new Float32Array(area),span=2*radius+1;
  for(let y=0;y<size;y++){
    let sum=0;
    for(let x=-radius;x<=radius;x++)sum+=field[y*size+clamp(x,0,255)];
    for(let x=0;x<size;x++){
      tmp[y*size+x]=sum/span;
      sum+=field[y*size+Math.min(255,x+radius+1)]-field[y*size+Math.max(0,x-radius)];
    }
  }
  for(let x=0;x<size;x++){
    let sum=0;
    for(let y=-radius;y<=radius;y++)sum+=tmp[clamp(y,0,255)*size+x];
    for(let y=0;y<size;y++){
      out[y*size+x]=sum/span;
      sum+=tmp[Math.min(255,y+radius+1)*size+x]-tmp[Math.max(0,y-radius)*size+x];
    }
  }
  return out;
}

export function analyzeShape(rgba: Uint8Array) {
  const labels=new Uint8Array(area).fill(255), light=new Float32Array(area);
  for(let p=0;p<area;p++){
    const i=p*4;
    if(rgba[i+3]<40)continue;
    labels[p]=pigment(rgba[i],rgba[i+1],rgba[i+2]);
    light[p]=luma(rgba[i],rgba[i+1],rgba[i+2])/255;
  }
  // Remove isolated pigment specks without displacing the outside contour.
  for(let pass=0;pass<2;pass++){
    const prev=labels.slice();
    for(let p=size+1;p<area-size-1;p++){
      if(prev[p]===255)continue;
      const a=prev[p-1], b=prev[p+1], c=prev[p-size], d=prev[p+size];
      if(a!==255 && ((a===b && (a===c || a===d)) || (a===c && a===d)))labels[p]=a;
      else if(b!==255 && b===c && b===d)labels[p]=b;
    }
  }
  const sums=Array.from({length:16},()=>[0,0,0,0]);
  const distance=new Float32Array(area);
  for(let p=0;p<area;p++){
    const id=labels[p];if(id===255)continue;
    const i=p*4,s=sums[id];s[0]+=rgba[i];s[1]+=rgba[i+1];s[2]+=rgba[i+2];s[3]++;
    distance[p]=[p-1,p+1,p-size,p+size].some(q=>labels[q]!==id)?0:300;
  }
  for(let p=size+1;p<area-size-1;p++)
    distance[p]=Math.min(distance[p],distance[p-1]+1,distance[p-size]+1,distance[p-size-1]+1.414,distance[p-size+1]+1.414);
  for(let p=area-size-2;p>size;p--)
    distance[p]=Math.min(distance[p],distance[p+1]+1,distance[p+size]+1,distance[p+size+1]+1.414,distance[p+size-1]+1.414);
  // Recover creases between adjacent parts of the same pigment (petals, bricks, finger joints).
  const smooth=new Float32Array(area),gx=new Float32Array(area),gy=new Float32Array(area),strength=new Float32Array(area);
  for(let p=2*size+2;p<area-2*size-2;p++){
    if(labels[p]===255)continue;
    let sum=light[p]*4,weight=4;
    for(const offset of [-size-1,-size,-size+1,-1,1,size-1,size,size+1]){
      if(labels[p+offset]===255)continue;
      sum+=light[p+offset];weight++;
    }
    smooth[p]=sum/weight;
  }
  for(let p=2*size+2;p<area-2*size-2;p++){
    if(labels[p]===255 || distance[p]<2)continue;
    gx[p]=smooth[p+2]-smooth[p-2];gy[p]=smooth[p+2*size]-smooth[p-2*size];
    strength[p]=Math.hypot(gx[p],gy[p]);
  }
  const ridges=new Uint8Array(area), relief=new Float32Array(area);
  for(let p=2*size+2;p<area-2*size-2;p++){
    const ax=Math.abs(gx[p]), ay=Math.abs(gy[p]);
    const step=ay<ax*.42?1:ax<ay*.42?size:gx[p]*gy[p]>0?size+1:size-1;
    if(strength[p]>.073 && strength[p]>=strength[p-step] && strength[p]>strength[p+step])ridges[p]=1;
    relief[p]=clamp(strength[p]*3);
    if(ridges[p])distance[p]=Math.min(distance[p],.45);
  }
  for(let p=size+1;p<area-size-1;p++)distance[p]=Math.min(distance[p],distance[p-1]+1,distance[p-size]+1);
  for(let p=area-size-2;p>size;p--)distance[p]=Math.min(distance[p],distance[p+1]+1,distance[p+size]+1);
  const height=blur(Float32Array.from(distance,(d,p)=>labels[p]===255?0:Math.min(10,d)*.68+smooth[p]*16),2);
  const palette=sums.map(s=>s.slice(0,3).map(c=>c/Math.max(1,s[3])));
  return {rgba,labels,light,distance,palette,ridges,relief,height};
}

function simplify(line: number[][], tolerance=.8): number[][] {
  if(line.length<3)return line;
  const [x,y]=line[0], [u,v]=line[line.length-1],dx=u-x,dy=v-y;
  let best=tolerance*tolerance,split=0;
  for(let i=1;i<line.length-1;i++){
    const [a,b]=line[i],t=clamp(((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy||1));
    const error=(a-x-t*dx)**2+(b-y-t*dy)**2;
    if(error>best){best=error;split=i}
  }
  return split?simplify(line.slice(0,split+1),tolerance).slice(0,-1).concat(simplify(line.slice(split),tolerance)): [line[0],line[line.length-1]];
}

// Trace shared borders once. A path ends at a junction so separately colored parts stay editable.
function paths(edges: Map<number, Set<number>>){
  const result: string[]=[];
  function trace(start: number,next: number){
    const points=[start];let a=start,b=next;
    while(true){
      edges.get(a)!.delete(b);edges.get(b)!.delete(a);points.push(b);
      const links=edges.get(b)!;
      if(links.size!==1 || b===start)break;
      a=b;b=links.values().next().value!;
    }
    if(points.length<5)return;
    const coords=simplify(points.map(n=>[n%257,Math.floor(n/257)]));
    const closed=points[0]===points.at(-1);
    if(coords.length<2)return;
    result.push('<path d="M'+coords.map(p=>p.join(' ')).join(' L')+(closed?' Z':'')+'"/>');
  }
  for(const [a,links] of edges)if(links.size!==2)while(links.size)trace(a,links.values().next().value!);
  for(const [a,links] of edges)while(links.size)trace(a,links.values().next().value!);
  return result.join('');
}

export function outlineSVG({labels,ridges}: Shape,credit: string) {
  const outer=new Map<number, Set<number>>(),inside=new Map<number, Set<number>>();
  function edge(a: number,b: number,left: number,right: number){
    if(left===right)return;
    const map=left===255 || right===255?outer:inside;
    if(!map.has(a))map.set(a,new Set());
    if(!map.has(b))map.set(b,new Set());
    map.get(a)!.add(b);map.get(b)!.add(a);
  }
  for(let y=1;y<size;y++)for(let x=1;x<size;x++){
    const p=y*size+x,v=y*257+x;
    edge(v,v+257,labels[p],labels[p-1]);edge(v,v+1,labels[p],labels[p-size]);
  }
  const creases=new Map<number, Set<number>>();
  for(let p=size+1;p<area-size-1;p++)if(ridges[p]){
    const v=p+Math.floor(p/size);
    for(const [offset,delta] of [[1,1],[size,257],[size+1,258],[size-1,256]]){
      if(!ridges[p+offset])continue;
      if(offset>size-2 && offset!==size && (ridges[p+size] || ridges[p+(offset-size)]))continue;
      if(!creases.has(v))creases.set(v,new Set());
      if(!creases.has(v+delta))creases.set(v+delta,new Set());
      creases.get(v)!.add(v+delta);creases.get(v+delta)!.add(v);
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><metadata>'+credit+'</metadata><g fill="none" stroke="#202124" stroke-linejoin="round" stroke-linecap="round"><g stroke-width="2.5">'+paths(outer)+'</g><g stroke-width="1.25">'+paths(inside)+paths(creases)+'</g></g></svg>';
}

// The flag design sits beneath one continuous glass surface. Pigment boundaries
// are printed details, so only the outside silhouette contributes to its bevel.
function flagGlass(rgba: Uint8Array, banner?: Uint8Array) {
  const distance = new Float32Array(area);
  for (let p = 0; p < area; p++) {
    distance[p] = rgba[p*4+3] > 32 ? size : 0;
  }
  for (let p = size+1; p < area-size-1; p++) {
    distance[p] = Math.min(distance[p], distance[p-1]+1, distance[p-size]+1,
      distance[p-size-1]+Math.SQRT2, distance[p-size+1]+Math.SQRT2);
  }
  for (let p = area-size-2; p > size; p--) {
    distance[p] = Math.min(distance[p], distance[p+1]+1, distance[p+size]+1,
      distance[p+size+1]+Math.SQRT2, distance[p+size-1]+Math.SQRT2);
  }

  const relief = blur(Float32Array.from(distance, d => 8*(1-Math.exp(-d/6))), 1);
  const out = Buffer.alloc(rgba.length);
  for (let p = 0; p < area; p++) {
    const i = p*4, alpha = rgba[i+3];
    if (!alpha) continue;
    const x = p%size, y = Math.floor(p/size);
    const nx = (relief[p-1] - relief[p+1])*.5 || 0;
    const ny = (relief[p-size] - relief[p+size])*.5 || 0;
    const rim = clamp(Math.hypot(nx,ny));
    // Sample the design just inside the curved surface to refract the rim.
    const sx = clamp(Math.round(x-2*nx),0,size-1);
    const sy = clamp(Math.round(y-2*ny),0,size-1);
    const si = (sy*size+sx)*4;
    const src = rgba[si+3] > 32 ? si : i;
    const pigment = rgba.subarray(src,src+3);
    const luminance = luma(pigment[0],pigment[1],pigment[2])/255;
    // Two reflected studio strips follow the wave and roll over the bevel.
    const wave = Math.sin(x/24 + y/116);
    const reflection = x/size + .24*y/size + .052*wave + .21*nx + .14*ny;
    const strip = (center: number, width: number) => Math.exp(-Math.pow((reflection-center)/width, 2));
    const edgeFacingLight = clamp(-.8*nx-.75*ny+.2);
    const edgeGlint = Math.exp(-Math.pow((distance[p]-2.8)/1.1, 2));
    const reflectedEdge = Math.exp(-Math.pow((nx+.72*ny+.30)/.075, 2));
    const highlight = .62*strip(.64,.032) + .43*strip(.69,.009) +
      .15*strip(.92,.1) + .94*edgeGlint*(.48+.52*edgeFacingLight) +
      .80*reflectedEdge + .45*rim*edgeFacingLight;
    const absorption = clamp(.02+.07*(1-wave)+.75*rim);
    // Use clear glass for the pole and cobalt glass for the pedestal.
    const fitting = banner && !banner[p];
    const cobalt = fitting && pigment[2] > pigment[0];
    const clear = fitting && !cobalt;
    for (let k=0; k<3; k++) {
      const tint = clear ? [178,209,243][k] : cobalt ? [21,63,176][k] : pigment[k];
      const body = mix(tint, [198,224,255][k], .07+.11*luminance);
      const edge = mix(tint*.37,[5,38,113][k],.60);
      out[i+k] = Math.round(mix(mix(body,edge,absorption),255,clamp(highlight)));
    }
    out[i+3] = Math.round(alpha*clamp((clear ? .25 : .84-.37*luminance)+.55*rim+.35*highlight));
  }
  return out;
}

const pixelPalette=[[48,28,67],[88,45,107],[131,73,149],[182,114,177],[75,155,149],[120,207,173],[176,237,199],[236,238,199]];

export function renderStyle(shape: Shape,style: Style,flag=false,banner?: Uint8Array){
  if (flag && style === 'Liquid glass') return flagGlass(shape.rgba,banner);
  const {rgba,labels,light,distance,palette}=shape, out=Buffer.alloc(rgba.length);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dst=(y*size+x)*4;
    const p=style==='Pixel art'?Math.min(255,y-y%5+2)*size+Math.min(255,x-x%5+2):dst/4;
    const i=p*4,id=labels[p];
    if(id===255)continue;
    let alpha=rgba[i+3],r=rgba[i],g=rgba[i+1],b=rgba[i+2];
    const d=distance[p],v=light[p],c=palette[id],avg=luma(c[0],c[1],c[2])/255;
    const grain=(((x*1103515245 ^ y*12345 ^ x*y*71)>>>4)%101)/100-.5;
    const base=[r,g,b],bright=Math.max(r,g,b),dark=Math.min(r,g,b);
    const pale=clamp((dark/255-.42)*2.7)*clamp((bright/255-.59)*4);
    const warm=id===4||id===5||id===6||id===15;
    const ink=flag?base:(id===3||pale>.65?[246,221,172]:warm?[249,100,24]:[13,45,66]);
    let color;
    switch(style){
      case 'Liquid glass':{
        // Blue edge absorption, clear body, and two studio softboxes reflected in the curved bevel.
        const h=shape.height;
        const normalX=clamp((h[p-1]-h[p+1])*.38,-1,1),normalY=clamp((h[p-size]-h[p+size])*.38,-1,1);
        const edge=Math.sqrt(Math.min(1,normalX*normalX+normalY*normalY));
        const strip=(t: number,w: number)=>Math.exp(-(t*t)/(w*w));
        const reflectedX=normalX*.78+normalY*.18+x/size*.40;
        const reflectedY=normalY*.84-normalX*.24+y/size*.30;
        const softbox=strip(reflectedX+.59*reflectedY+.22,.078)+.82*strip(reflectedY-.52,.043);
        const darkBand=strip(reflectedX-.27,.16)*.72+strip(reflectedY+.40,.10)*.42;
        // Cobalt fittings and clear optical glass have different transmission.
        const bluePart=Math.max(clamp((b-r+8)/65)*clamp((b-g+15)/52),warm?clamp((bright-dark-65)/110)*.84:0);
        const cobalt=clamp(bluePart*.62+edge*.78+darkBand*.55);
        const colored=[2,40,167];
        const body=[196,220,247];
        color=body.map((ch,k)=>mix(mix(ch,colored[k]*(.67+.30*v),cobalt),255,clamp(softbox+.32*edge*clamp(-normalX-normalY))));
        alpha*=clamp(.30+bluePart*.43+edge*.67+darkBand*.45+softbox*.59);
        break;
      }
      case 'Anime':{
        const tone=v-avg,shade=tone<-.11?.71:tone<-.02?.88:tone>.10?1.15:1.02;
        const line=d<.65?.58:d<1.5?.83:1;
        color=c.map((ch,k)=>(mix(mix(ch,[222,192,140][k],.22),base[k],.18)*shade+grain*10)*(d<.8?.66:line));
        break;
      }
      case 'Cut paper':{
        const above=labels[Math.max(0,p-2*size-2)], below=labels[Math.min(area-1,p+2*size+2)];
        const lifted=above!==id?.20:below!==id?-.30:0;
        const relief=clamp((v-.16)/.77);
        const plane=Math.floor(relief*4)/4;
        const offsetShadow=shape.ridges[Math.max(0,p-3*size-2)]||shape.ridges[Math.max(0,p-2*size-1)];
        const factor=.88+plane*.15+lifted+grain*.083-(offsetShadow?.12:0);
        const paper=flag?base:id===3||pale>.65?[242,223,182]:warm?[225,136,48]:[27,125,124];
        const seam=shape.relief[p];
        color=paper.map((ch,k)=>mix(mix(mix(ch,base[k],flag?.72:.05),[242,221,182][k],pale),[230,215,189][k],.055)*factor*(1-.34*seam));
        break;
      }
      case 'Risograph':{
        const dot=Math.cos((x+y*.35)*2.04)+Math.cos((y-x*.35)*2.04);
        const underprint=labels[Math.max(0,p-2)]!==id;
        const factor=.97+grain*.12-(dot>.95-(avg-v)*4?.20:0);
        const shadow=clamp((avg-v)*4.4+shape.relief[p]*.69+(d<1?.36:.03));
        const highlight=clamp((v-avg-.045)*6)*.43+(d<1.15 && v>avg+.015?.39:0);
        color=(flag?base:ink).map((ch,k)=>mix(mix(ch,[11,32,49][k],shadow*(flag?.43:.88)),[245,225,188][k],clamp((underprint?.50:.035)+highlight))*factor);
        break;
      }
      case 'Pixel art':{
        const tone=clamp(v+.18*(v-avg)+(d<1?- .14:0));
        color=flag?[r,g,b].map(ch=>Math.round(ch/32)*32):pixelPalette[Math.round(tone*7)];
        alpha=255;break;
      }
      case 'Blueprint':{
        const draft=d<.85?.96:d<1.8?.57:Math.abs(d-5)<.55 && (x+y)%12<7?.38:0;
        const shade=.65+.48*v;
        color=[6,32,54].map((ch,k)=>mix(ch*shade,[222,241,241][k],draft));
        break;
      }
      case 'Embroidery':{
        // Alternate the direction of the yarn at each patch, with a corded border.
        const angle=.48+(id%4)*.46,along=x*Math.cos(angle)+y*Math.sin(angle),across=-x*Math.sin(angle)+y*Math.cos(angle);
        const stitch=d<3?Math.cos((x+y)*1.37):Math.cos(across*1.7+.35*Math.sin(along*.83));
        const twist=Math.cos(along*.94+Math.floor(across/3.7)*1.7);
        const factor=.87+.19*stitch+.067*twist+.44*clamp(v-avg,-.24,.23)+grain*.038;
        const yarn=flag?base:id===3||pale>.65?[233,196,134]:warm?[210,123,42]:id===11||id===12?[42,80,123]:c;
        const piping=d<2.3?.74:1;
        color=yarn.map((ch,k)=>mix(ch,base[k],.22)*factor*piping+(d<2?13:3));break;
      }
      default:throw new Error('Unknown art style '+style);
    }
    for(let k=0;k<3;k++)out[dst+k]=Math.round(clamp(color[k],0,255));
    out[dst+3]=Math.round(alpha);
  }
  return out;
}
