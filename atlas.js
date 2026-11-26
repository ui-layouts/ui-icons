const el = id => document.getElementById(id);
const groups = ['All collections', ...new Set(catalog.map(item => item.collection))];
const lead = ['maracas','whistle','stopwatch','football-helmet','grand-piano','acoustic-guitar','fried-egg'];
const all = [...lead.map(id => catalog.find(item => item.id === id)), ...catalog.filter(item => !lead.includes(item.id))];
const wrap = (i,n) => ((i % n) + n) % n;
let items = all, position = 3, style = styles[0], frame, start, dragged, accumulated = 0, lastWheel = 0, lastStep = 0;
const slug = s => s.toLowerCase().replaceAll(' ','-');
const active = () => items[wrap(Math.round(position),items.length)];
const asset = (item,s) => 'assets/'+item.id+'/'+slug(s)+'.png';
for (const g of groups) el('collection').add(new Option(g));
const sprites = Array.from({length:9}, () => {
  const b = document.createElement('button'); b.className='sprite'; b.tabIndex=-1;
  const img=new Image(); img.alt=''; img.draggable=false; b.append(img); el('orbit').append(b);
  b.onclick=()=>{if(!dragged) slide(Number(b.dataset.offset))}; return b;
});
const swatches = styles.map(s=>{
  const b=document.createElement('button'); b.className='swatch';
  const img=new Image(); img.alt=''; b.append(img,document.createTextNode(s));
  b.onclick=()=>{style=s; draw(); details()}; el('styles').append(b); return b;
});
function draw(){
  const stage=el('stage'), w=stage.clientWidth,h=stage.clientHeight;
  const mobile=w<650, step=mobile?.31:.173;
  sprites.forEach((b,i)=>{
    const offset=i-4, delta=offset+Math.round(position)-position;
    const item=items[wrap(Math.round(position)+offset,items.length)];
    const x=step*delta/(1+(mobile?.075:.06)*Math.abs(delta));
    const size=Math.min(w*(mobile?.44:.24),h*.59)/(1+Math.abs(delta)*.31);
    b.hidden=Math.abs(delta)>Math.min(3.95,Math.floor(items.length/2)+.01);
    b.style.left=(50+100*x)+'%'; b.style.top=(65-178*x*x)+'%';
    b.style.setProperty('--size',size+'px'); b.dataset.offset=offset;
    b.setAttribute('aria-label',item.name);
    const img=b.firstChild, url=asset(item,style); if(img.getAttribute('src')!==url)img.src=url;
  });
  el('stage').querySelector('rect').setAttribute('x',mobile?'280':'370');
  el('stage').querySelector('rect').setAttribute('width',mobile?'440':'260');
}
function details(){
  const item=active(), filename=item.id+'-'+slug(style)+'.png';
  el('title').textContent=item.name;el('download').href=asset(item,style);el('download').download=filename;
  swatches.forEach((b,i)=>{b.firstChild.src=asset(item,styles[i]);b.setAttribute('aria-pressed',styles[i]===style);b.style.marginTop=Math.max(0,9-Math.abs(i-4)*2)+'px'});
  const index=el('collection').selectedIndex;
  el('priorGroup').textContent='‹ '+groups[wrap(index-1,groups.length)];
  el('nextGroup').textContent=groups[wrap(index+1,groups.length)]+' ›';
  el('command').textContent='gh api -H "Accept: application/vnd.github.raw+json" repos/ui-layouts/3d-icons/contents/'+asset(item,style)+' > '+filename;
  el('cliInfo').textContent='Run in your project with GitHub CLI signed in to an account with repository access.';
}
function slide(by){
  cancelAnimationFrame(frame);const from=position,target=Math.round(position)+by,t0=performance.now();
  function tick(t){const k=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(t-t0)/200);
    position=from+(target-from)*(1-(1-k)**3);draw();if(k<1)frame=requestAnimationFrame(tick);else details()}
  tick(t0);
}
function chooseGroup(index){
  cancelAnimationFrame(frame);el('collection').selectedIndex=wrap(index,groups.length);
  items=el('collection').selectedIndex?all.filter(i=>i.collection===el('collection').value):all;
  position=0;draw();details();
}
el('collection').onchange=()=>chooseGroup(el('collection').selectedIndex);
el('priorGroup').onclick=()=>chooseGroup(el('collection').selectedIndex-1);
el('nextGroup').onclick=()=>chooseGroup(el('collection').selectedIndex+1);
el('prev').onclick=()=>slide(-1);el('next').onclick=()=>slide(1);
const stage=el('stage');
stage.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();slide(e.key==='ArrowRight'?1:-1)}};
stage.onpointerdown=e=>{if(e.button!==0)return;cancelAnimationFrame(frame);start={x:e.clientX,pos:position,id:e.pointerId};dragged=false};
stage.onpointermove=e=>{if(!start||start.id!==e.pointerId)return;const dx=e.clientX-start.x;
  if(Math.abs(dx)>4&&!dragged){dragged=true;stage.setPointerCapture(e.pointerId)}
  if(dragged){position=start.pos-dx/Math.max(70,stage.clientWidth*.14);draw()}};
function release(){if(start&&dragged)slide(0);start=null}
stage.onpointerup=release;stage.onpointercancel=release;stage.onpointerleave=()=>{if(!dragged)start=null};
stage.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const t=performance.now();
 if(t-lastWheel>140)accumulated=0;lastWheel=t;accumulated+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?16:1);
 if(Math.abs(accumulated)>=35&&t-lastStep>190){slide(Math.sign(accumulated));accumulated=0;lastStep=t}},{passive:false});
let timer;
function toast(s){clearTimeout(timer);el('status').textContent=s;timer=setTimeout(()=>el('status').textContent='',2200)}
el('copy').onclick=async()=>{try{const blob=fetch(el('download').href).then(r=>{if(!r.ok)throw Error();return r.blob()});
 await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);toast('PNG copied')}catch{toast('Clipboard unavailable. Use Download PNG.')}};
el('cli').onclick=()=>el('cliDialog').showModal();
el('copyCommand').onclick=async()=>{try{await navigator.clipboard.writeText(el('command').textContent);el('cliDialog').close();toast('CLI command copied')}catch{const r=document.createRange();r.selectNodeContents(el('command'));getSelection().removeAllRanges();getSelection().addRange(r)}};
function results(){const q=el('query').value.toLowerCase().trim();el('results').replaceChildren();
 for(const item of all.filter(i=>(i.name+' '+i.collection).toLowerCase().includes(q))){const b=document.createElement('button');b.textContent=item.name+' · '+item.collection;
 b.onclick=()=>{chooseGroup(0);position=items.indexOf(item);draw();details();el('searchDialog').close()};el('results').append(b)}
 if(!el('results').childElementCount)el('results').textContent='No matching icons.'}
el('find').onclick=()=>{el('query').value='';results();el('searchDialog').showModal();el('query').focus()};el('query').oninput=results;
new ResizeObserver(draw).observe(stage);draw();details();
