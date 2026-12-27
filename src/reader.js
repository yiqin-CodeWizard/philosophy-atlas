'use strict';
const $=(selector,parent=document)=>parent.querySelector(selector);
const $$=(selector,parent=document)=>[...parent.querySelectorAll(selector)];
const data=JSON.parse($('#anthology').textContent), people=data.all;
const named=new Map(people.map(p=>[p.id,p])), stages=['baby','young','middle','elder'];
const alpha=people.slice().sort((a,b)=>a.name.localeCompare(b.name,'en'));
const clean=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
const html=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const icon=(id)=>`<svg class="ico" aria-hidden="true"><use href="#${id}"/></svg>`;
const $main=$('#main'), panel=$('#panel'), $body=$('#panelBody'), smallScreen=matchMedia('(max-width:780px)');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const mention=s=>$('#updates').textContent=s;
const storage={
 load(k,f){try{return JSON.parse(localStorage.getItem('ink-reader-2/'+k))??f}catch{return f}},
 save(k,o){try{localStorage.setItem('ink-reader-2/'+k,JSON.stringify(o));return true}catch{return false}}
};
const prefs=storage.load('prefs',{scale:1,motion:true});
const saved=new Set(storage.load('saved',[]).filter(id=>named.has(id)));
let filters={term:'',period:'all',sort:'period',saved:false};
let mode='essay', current='14a', two=['16a','81a'], age=0, route='', about='',pickType='', trigger, pickQuery, focused, fx, dialogFx;
let drawerScroll=0,stepDirection=1, pane='purpose', opened=new Set(['purpose']),readView=people;
const scrollCache=new Map(), priorOpen=new Map();
const searchables=people.map(p=>({id:p.id,title:clean(p.name+p.alias),topic:clean(p.topic+data.sections[p.section]),
 copy:clean([p.anchor,p.purpose,p.value,...stages.map(k=>p[k])].join(' '))}));
function matches(f){
 const q=clean(f.term),catalog=f.sort==='name'?alpha:people;
 const ranked=[[],[],[],[]];
 for(const p of catalog){
  if((f.saved&&!saved.has(p.id))||(f.period!=='all'&&Number(f.period)!==p.section))continue;
  const r=searchables[p.num-1],rank=!q||r.title.startsWith(q)?0:r.title.includes(q)?1:r.topic.includes(q)?2:r.copy.includes(q)?3:-1;
  if(rank>=0)ranked[rank].push(p)
 }
 return ranked.flat()
}
function resetScope(){filters={term:'',period:'all',sort:'period',saved:false};readView=people}
function anim(){return !reduce.matches&&prefs.motion!==false&&!!window.gsap}
function applyPrefs(){
 document.documentElement.dataset.size=['small','normal','large','largest'][prefs.scale]||'normal';
 if(!anim())finishFx()
}
function endPanelMotion(){if(dialogFx){dialogFx.progress(1);dialogFx=null}}
function finishFx(){if(fx){fx.progress(1);fx=null}if(window.gsap){for(const t of gsap.getTweensOf('.fold-body,.fold-plus,.fold-answer'))t.progress(1)}}
function motion(kind,dir=1){
 if(!anim()||mode==='map'||mode==='timeline')return;
 const t=fx=gsap.timeline({defaults:{ease:'power3.out'}}),clear='transform,opacity,visibility,clipPath';
 if(mode==='read'&&kind!=='restore'){
  const first=kind==='opening';
  t.from('.rotor',{rotation:dir*(first?-80:-42),transformOrigin:'50% 50%',duration:first?1.05:.72,clearProps:'transform'},0)
   .from('.sunprint',{clipPath:dir>0?'inset(0% 100% 0% 0%)':'inset(0% 0% 0% 100%)',duration:first?.8:.55,clearProps:'clipPath'},0)
   .from('.headline .inscription',{yPercent:104*dir,duration:first?.74:.49,clearProps:'transform'},.015)
   .from('.meta,.fold,.authorship',{y:dir*10,opacity:0,stagger:.042,duration:first?.53:.36,clearProps:clear},.055)
   .from('.active-tick',{scaleY:.12,transformOrigin:'50% 100%',duration:.35,clearProps:'transform'},.08);
 }else if(mode==='ages'){
  t.from('.lines article:nth-child(-n+6)',{y:12,opacity:0,duration:.41,stagger:.035,clearProps:clear},0)
 }else if(mode==='compare'&&kind==='swap'){
  t.from('.paired [data-col="'+dir+'"]',{x:dir===0?-14:14,opacity:0,duration:.4,stagger:.032,clearProps:clear})
 }else if(kind!=='restore'){
  t.from('.chapter-head,.lead-in,.paired,.essay-copy,.pair-menu',{y:15,opacity:0,duration:.51,stagger:.05,clearProps:clear})
 }
}
reduce.addEventListener('change',()=>{if(!anim()){endPanelMotion();finishFx()}});
const files=/*ART*/null;
const art={};
for(const [name,uri] of Object.entries(files)){let i=art[name]=new Image();i.src=uri}
const tiles={
 thinkers:['15a','16a','70a','83a','81a','7a','23d','9a','56a'],
 voices:['74a','96b','99a','80a','95a','96a','89a','89c','100a']
};
const emblems=[
 '1a 3a 20a 23a 25a 31a 32a 41a 44b 45a 50a 57a 75a 77a 85a 89b 94a 104a 108b 115a',
 '2a 10a 12b 13a 14b 17a 19b 21b 23c 27a 33b 39a 42b 43a 46a 49b 52a 59a 61b 64a 65a 69a 79a 84b 88a 92a 93a 102a 104b 105a 110a 114b 121a',
 '4a 4b 4c 6a 18a 18b 24a 26a 26b 28a 29a 30a 30b 34a 35a 35b 36a 40a 44a 49a 51a 55a 57b 76a 90a 90b',
 '8a 17b 19a 22a 23b 29b 33a 42a 48a 52b 53a 54b 58a 59b 60a 66a 68a 78a 78b 82a 84c 88b 102b 102c 111a 111b 116a 116b 116c 117a 117b 123a 124a',
 '5a 13b 17c 21a 24b 37a 47a 56b 63b 67a 71a 81b 86a 93c 100b 103a 109a 109b 112a 112b 112c 113a 119b 120a',
 '5b 8b 8c 11a 12a 22b 37b 38a 41b 54a 54c 61a 84a 85b 93b 98a 122a',
 '20b 62a 72a 82b 93c 101a 106a 108a 114a 118a 119a','63a 67b 91a 94b 97a 97b 107a 118b',
 '87a 88c 110b 110c 125a 125b 125c'
].map(line=>line.split(' '));
const inkColors=['#c87542','#e34c23','#578682','#d47832','#ae533c','#d7a442','#537b91','#d76134','#487e78'];
function media(p){
 if(p.id==='14a')return ['socrates',0];
 for(const [nm,ids] of Object.entries(tiles))if(ids.includes(p.id))return [nm,ids.indexOf(p.id)];
 const n=emblems.findIndex(ids=>ids.includes(p.id));
 return ['plate',n<0?p.num%9:n]
}
// The original portrait has a transparent ground. The other plates are 3 × 3 ink-on-paper
// sheets. Compositing leaves the interior of the etching opaque against the coloured disc.
const printCache=new Map();
function drawCut(canvas){
 const id=canvas.dataset.cut,p=named.get(id),[sheet,n]=media(p),src=art[sheet];
 if(!src.complete){src.addEventListener('load',()=>{if(canvas.isConnected)drawCut(canvas)},{once:true});return}
 if(!src.naturalWidth)return;
 const key=sheet+n,whole=sheet==='socrates',w=whole?src.naturalWidth:Math.round(src.naturalWidth/3);
 canvas.width=canvas.height=w;
 let ctx=canvas.getContext('2d',{willReadFrequently:!whole});
 if(printCache.has(key)){ctx.drawImage(printCache.get(key),0,0);return}
 if(whole){ctx.drawImage(src,0,0);return}
 ctx.drawImage(src,(n%3)*w,Math.floor(n/3)*w,w,w,0,0,w,w);
 const pixels=ctx.getImageData(0,0,w,w),b=pixels.data,q=new Uint32Array(w*w);
 let a=0,z=0;
 // Matte only paper that is reachable from the page edge. Keep fine
 // hatching from opening a path through a face or white garment.
 const paper=new Uint8Array(w*w);
 const dilation=new Uint8Array(w*w);
 for(let i=0;i<paper.length;i++)paper[i]=b[i*4]<207;
 for(let i=0;i<w*w;i++)dilation[i]=paper[i-2]||paper[i-1]||paper[i]||paper[i+1]||paper[i+2]||0;
 for(let i=0;i<w*w;i++)paper[i]=dilation[i-w*2]||dilation[i-w]||dilation[i]||dilation[i+w]||dilation[i+w*2]||0;
 function scan(i){if(i<0||i>=w*w||b[i*4+3]===0||paper[i])return;b[i*4+3]=0;q[z++]=i}
 for(let x=0;x<w;x++){scan(x);scan(w*(w-1)+x);scan(x*w);scan(x*w+w-1)}
 while(a<z){let i=q[a++];scan(i+1);scan(i-1);scan(i+w);scan(i-w)}
 for(let r=0;r<3;r++){
  const stop=z;
  for(let j=0;j<stop;j++)for(const k of [q[j]-1,q[j]+1,q[j]-w,q[j]+w]){
   if(k>=0&&k<w*w&&b[k*4+3]&&b[k*4]>=226){b[k*4+3]=0;q[z++]=k}
  }
 }
 for(let i=0;i<b.length;i+=4)if(b[i+3]){const v=b[i]/255;b[i]=v*249;b[i+1]=v*245;b[i+2]=v*233}
 ctx.putImageData(pixels,0,0);printCache.set(key,canvas)
}
function paint(root){
 const thumbnails=new Map();
 for(const c of $$('canvas[data-cut]',root)){
  if(!c.closest('.mini')){drawCut(c);continue}
  const id=c.dataset.cut,key=media(named.get(id)).join('-');
  const src=art[media(named.get(id))[0]];
  if(!src.complete){src.addEventListener('load',()=>{if(c.isConnected)paint(c.parentNode)},{once:true});continue}
  if(!thumbnails.has(key)){
   const stamp=document.createElement('canvas');stamp.dataset.cut=id;drawCut(stamp);thumbnails.set(key,stamp)
  }
  c.width=c.height=168;c.getContext('2d').drawImage(thumbnails.get(key),0,0,168,168)
 }
}
function shade(p){return p.id==='14a'?'#e24d28':inkColors[(p.section+Math.floor(p.num/3))%inkColors.length]}
function mini(p){return `<div aria-hidden="true" class="mini" style="--disk:${shade(p)}"><canvas data-cut="${p.id}"></canvas></div>`}
function engraving(p){
 const [code]=media(p);
 let ticks='';
 for(let i=0;i<120;i++){
   let r=i%10===0?13:i%5===0?7:3;
   ticks+=`<path d="M260 19v${r}" transform="rotate(${i*3} 260 260)"/>`
 }
 return `<figure class="plate ${code}" aria-hidden="true" style="--disk:${shade(p)}">
  <div class="sunprint"></div>
  <svg class="orbit" viewBox="0 0 520 520" fill="none" stroke="currentColor">
    <g class="rotor"><g stroke-width=".8">${ticks}</g>
    <circle cx="260" cy="260" r="221.5" stroke-width=".65"/>
    <circle cx="260" cy="260" r="241" stroke-width=".7" stroke-dasharray="9 151 90 126 205 108 140 197 230 257"/>
    <g transform="rotate(${p.num*11%360} 260 260)">
    <circle cx="260" cy="38.5" r="4.5" fill="currentColor"/><circle cx="260" cy="481.5" r="5.5" fill="var(--paper)"/>
    </g></g>
  </svg>
  <canvas class="cut" data-cut="${p.id}"></canvas>
 </figure>`
}
function book(p){
 const on=saved.has(p.id),msg=on?'Remove from saved voices':'Save voice';
 return `<button class="save iconbtn" data-save="${p.id}" aria-label="${msg}, ${html(p.name)}" aria-pressed="${on}" title="${msg}">${icon('bookmark')}</button>`
}
function updateShelf(){
 $('#shelf').classList.toggle('has-saved',saved.size>0);$('#shelf').title=`Saved voices (${saved.size})`
}
function saveOne(button){
 const id=button.dataset.save,p=named.get(id),prev=saved.has(id);
 if(prev)saved.delete(id);else saved.add(id);
 if(filters.saved)readView=matches(filters);
 const ok=storage.save('saved',[...saved]);updateShelf();
 const msg=prev?'Save voice':'Remove from saved voices';
 $$('[data-save="'+id+'"]').forEach(el=>{el.setAttribute('aria-pressed',!prev);el.setAttribute('aria-label',msg+', '+p.name);el.title=msg});
 if(anim())gsap.fromTo(button.querySelector('svg'),{y:-5},{y:0,duration:.35,ease:'power3.out',overwrite:true,clearProps:'transform'});
 if(filters.saved&&mode==='read'){
  readView=matches(filters);if(!readView.some(r=>r.id===current)){resetScope()}
  renderPager(named.get(current))
 }
 if(mode==='ages'&&filters.saved){
  const dest=button.closest('article')?.nextElementSibling?.querySelector('button')||$('#main [data-reset]');
  button.closest('article').remove();$('.age-count').firstChild.textContent=matches(filters).length+' of '+people.length+' voices ';
  dest?.focus({preventScroll:true});
  if(!$('.lines article'))$('.lines').innerHTML='<p class="unfound">No voices in this selection. Clear your filter to see all voices.</p>'
 }
 let text=p.name+(prev?' removed from saved voices':' saved');
 if(!ok)text+=' for this session only';
 announce(text)
}
let flash;
function announce(message){
 mention(message);let el=$('#notice');
 if(!el){el=document.createElement('div');el.id='notice';el.setAttribute('aria-hidden','true');document.body.append(el)}
 el.textContent=message;el.hidden=false;clearTimeout(flash);
 if(anim())gsap.fromTo(el,{y:14,opacity:0},{y:0,opacity:1,duration:.24,overwrite:true});
 flash=setTimeout(()=>{el.hidden=true},2200)
}
function references(p){
 return `<div class="refs"><p>${html(p.anchor)}</p>${p.caveat?`<p class="subtle">${html(p.caveat)}</p>`:''}
 <div class="links">${p.refs.map(ref=>`<a href="${html(ref.url)}" target="_blank" rel="noopener noreferrer">${html(ref.title)} ${icon('external')}</a>`).join('')}</div>
 <p class="subtle">This imagined reply draws on the ideas in the readings. The words and advice are original.</p></div>`
}
function four(p){
 return `<dl class="four">${stages.map((k,i)=>`<div><dt>${data.ages[i]}</dt><dd>${html(p[k])}</dd></div>`).join('')}</dl>`
}
function block(p,k){
 if(k==='stages')return four(p);
 if(k==='evidence')return references(p);
 return `<p class="prose">${html(p[k])}</p>`
}
const questions={purpose:data.qa[0],value:data.qa[1],stages:'Four ages of a life',evidence:'Behind this voice'};
function row(p,k){
 const visible=opened.has(k);
 return `<section class="fold">
 <h2><button class="fold-handle" id="b-${k}" data-fold="${k}" aria-expanded="${visible}" aria-controls="r-${k}">${html(questions[k])}<span class="fold-plus" aria-hidden="true"></span></button></h2>
 <div id="r-${k}" class="fold-body" role="region" aria-labelledby="b-${k}" ${visible?'':'hidden'}><div class="fold-answer">${block(p,k)}</div></div>
 </section>`
}
function fold(button){
 const k=button.dataset.fold,yes=button.getAttribute('aria-expanded')!=='true',area=$('#r-'+k),inner=$('.fold-answer',area);
 button.setAttribute('aria-expanded',yes);
 if(yes){opened.add(k);pane=k}else opened.delete(k);
 priorOpen.set(current,Array.from(opened));
 area.hidden=false;area.inert=!yes;
 const top=button.getBoundingClientRect().top;
 const reveal=()=>{
  if(!yes)return;
  const rect=area.getBoundingClientRect();
  const amt=Math.min(rect.bottom-window.innerHeight+22,top-$('#top').getBoundingClientRect().bottom-8);
  if(amt>0)window.scrollBy({top:amt,behavior:anim()?'smooth':'instant'})
 };
 if(!anim()){area.hidden=!yes;area.style.cssText='';inner.style.cssText='';reveal();return}
 const from=area.style.height?parseFloat(area.style.height):yes?0:area.offsetHeight;
 gsap.killTweensOf([area,inner]);
 gsap.fromTo(area,{height:from},{height:yes?inner.offsetHeight:0,duration:yes?.43:.32,ease:'power3.inOut',onComplete(){
  area.style.height='';area.hidden=!yes;reveal()
 }});
 gsap.fromTo(inner,{opacity:yes?.15:1,y:yes?-6:0},{opacity:yes?1:0,y:yes?0:-5,duration:yes?.33:.19,delay:yes?.08:0,clearProps:'transform,opacity'})
}
function renderPager(p){
 const host=$('#paging');if(!host)return;
 const n=readView.length,at=readView.indexOf(p);
 const adjacent=sign=>readView[(at+sign+n)%n];
 const control=(s)=>`<button class="circle" data-step="${s}" ${n<2?'disabled':''} aria-label="${s===1?'Next':'Previous'} voice" title="${html(adjacent(s).name)}">${icon(s===1?'next':'prev')}</button>`;
 const scope=n!==people.length?'filtered voices':'voices';
 host.innerHTML=`${control(-1)}
  <button id="position" class="counter" data-pick="directory" title="Browse ${scope}" aria-label="Browse all ${scope}, ${at+1} of ${n}">${at+1}<span>/</span><span>${n}</span></button>
  ${control(1)}`;
 const rail=$('#scrub');
 if(!rail)return;
 const schedule=readView.map((r,i)=>`<i class="${i===at?'active-tick':i===0||readView[i-1].section!==r.section?'start-tick':i%5===0?'major-tick':''}"></i>`).join('');
 rail.hidden=n===1;
 rail.innerHTML=`<div class="notches" aria-hidden="true">${schedule}</div>
 <input type="range" id="point" min="0" max="${n-1}" value="${Math.max(0,at)}" aria-label="Choose a voice" aria-valuetext="${html(p.name)}">
 <output for="point" hidden></output>`;
 const range=$('input',rail),tip=$('output',rail);
 const preview=(i)=>{
  i=Math.max(0,Math.min(i,n-1));tip.hidden=false;tip.textContent=readView[i].name;
  const w=tip.offsetWidth/2,x=i/(n-1)*rail.offsetWidth;
  tip.style.left=`${Math.min(rail.offsetWidth-w,Math.max(w,x))}px`
 };
 range.onpointermove=e=>{if(e.pointerType==='mouse')preview(Math.round((e.clientX-range.getBoundingClientRect().left)/range.offsetWidth*(n-1)))};
 range.onpointerleave=()=>tip.hidden=true;
 range.oninput=()=>{preview(+range.value);range.setAttribute('aria-valuetext',readView[range.value].name)};
 range.onblur=()=>tip.hidden=true;
 range.onchange=()=>{tip.hidden=true;let i=+range.value;if(i!==at)go('read/'+readView[i].id,{dir:i>at?1:-1,focus:'#point',rail:true})}
}
function article(p){
 const isFiltered=readView.length!==people.length, count=p.name.length;
 return `<div class="opening">
 <div class="spread">
 <div class="front">
  ${engraving(p)}
  <div class="paging" id="paging" aria-label="Voice navigation"></div>
  ${isFiltered?`<button class="link scope-reset" data-reset>Clear voice filter ${icon('close')}</button>`:''}
 </div>
 <article class="ts-inline" id="read/${p.id}">
  <h1 class="title headline ${count>26?'length3':count>17?'length2':count>10?'length1':''}"><span class="inscription">${html(p.name)}</span></h1>
  <div class="tools">${book(p)}</div>
  <div class="scope meta"><div class="subject"><span>${html(p.topic)}</span><b aria-hidden="true"></b><span>${html(data.sections[p.section])}</span></div>${contextLinks(p)}</div>
  <div class="work">
   ${Object.keys(questions).map(k=>row(p,k)).join('')}
   <div class="authorship"><button class="link" data-pick="premise">${icon('info')}An imagined reply on life with AI</button>
   <button class="link action" data-go="compare/${pairOf(p.id).join('/')}" title="Compare this voice">${icon('compare')}Compare</button></div>
  </div>
 </article>
 </div>
 <div class="rail"><button class="link browse" data-pick="directory">${icon('list')} Browse voices</button><div id="scrub"></div><button class="link random" data-shuffle>${icon('shuffle')} Surprise me</button></div>
 </div>`
}
function step(s){
 if(readView.length<2)return;
 let at=readView.findIndex(p=>p.id===current);
 go('read/'+readView[(at+s+readView.length)%readView.length].id,{dir:s,focus:`[data-step="${s}"]`})
}
function pairOf(id){return data.paths.find(x=>x.slice(0,2).includes(id))?.slice(0,2)||[id,id==='124a'?'14a':'124a']}
function duo(){
 const idx=data.paths.findIndex(x=>x.slice(0,2).every(k=>two.includes(k))),path=data.paths[idx];
 const pair=two.map(id=>named.get(id));
 const line=(func,cls='')=>pair.map((p,i)=>{
  const byline=['pair-answer','pair-stage','pair-refs'].includes(cls)?`<span class="by-column">${html(p.name)}</span>`:'';
  return `<div class="${cls}" data-col="${i}">${byline}${func(p,i)}</div>`
 }).join('');
 return `<article class="deck">
 <div class="chapter-head"><h1>Two voices</h1><button class="text-control" data-pick="pairs">Eight guided pairings ${icon('down')}</button></div>
 <div class="lead-in">${path?`<h2>${html(path[2])}</h2><p>${html(path[3])}</p>`:`<p>${html(data.question)}</p>`}</div>
 <div class="paired">
 ${line((p,i)=>`<button class="select-name" data-pick="swap${i}" aria-label="Change ${html(p.name)}" title="Choose a voice">${mini(p)}<span>${html(p.name)} ${icon('down')}</span></button><div class="pair-small">${html(p.topic)}</div>`,'pair-title')}
 ${['purpose','value'].map(k=>`<h2>${questions[k]}</h2>${line(p=>block(p,k),'pair-answer')}`).join('')}
 <h2>Four ages of a life</h2>${stages.map((k,i)=>`<h3>${data.ages[i]}</h3>${line(p=>`<p class="prose">${html(p[k])}</p>`,'pair-stage')}`).join('')}
 <h2>Behind the voices</h2>
 ${line(p=>references(p),'pair-refs')}
 ${line(p=>`<a class="link action" href="#read/${p.id}">Read ${html(p.name)} ${icon('next')}</a>${book(p)}`,'pair-foot')}
 </div>
 <div class="bottom"><button class="link" data-pick="premise">${icon('info')} Imagined replies on life with AI</button>
 <a class="link action" href="#compare/${data.paths[(idx+1)%data.paths.length].slice(0,2).join('/')}">Next pairing ${icon('next')}</a></div>
 </article>`
}
function agesPage(){
 const selected=matches(filters);
 return `<article class="deck ages">
 <div class="chapter-head"><h1>Four ages of a life</h1><button class="text-control" data-pick="filter">Filter voices ${icon('down')}</button></div>
 <p class="brief">One imagined line from each thinker, written for a particular time of life.</p>
 <div class="age-switch">${data.ages.map((s,i)=>`<button aria-pressed="${age===i}" data-age="${i}">${s}</button>`).join('')}</div>
 <div class="age-count">${selected.length} of ${people.length} voices ${selected.length!==people.length?`<button class="link" data-reset>Clear filter ${icon('close')}</button>`:''}</div>
 <div class="lines">${selected.map(p=>`<article>
 <a href="#read/${p.id}">${mini(p)}<div><p class="prose">${html(p[stages[age]])}</p><span>${html(p.name)}</span></div></a>${book(p)}</article>`).join('')||'<p class="unfound">No voices in this selection. Clear your filter to see the full collection.</p>'}</div>
 <div class="bottom"><button class="link" data-top>Back to top</button><button class="link action" data-age="${(age+1)%4}">${data.ages[(age+1)%4]} ${icon('next')}</button></div>
 </article>`
}
function routes(){
 return data.paths.map(([a,b,title])=>`<a class="path" href="#compare/${a}/${b}"><div><h3>${html(title)}</h3><span>${html(named.get(a).name)} &amp; ${html(named.get(b).name)}</span></div>${icon('compare')}</a>`).join('')
}
function essay(){
 return `<article class="deck essay">
 <div class="essay-top">
 <div class="chapter-head"><h1>The empty chair</h1>
 <p class="brief">An introduction to ${people.length} imagined voices</p></div>
 <div class="essay-art" aria-hidden="true"><svg viewBox="0 0 260 158" fill="none" stroke="currentColor">
  <circle cx="130" cy="74" r="35" fill="var(--red)" stroke="none"/>
  ${Array.from({length:49},(_,i)=>`<path transform="rotate(${i*4-96} 130 74)" d="M130 32V${i%3===0?4:11}" stroke-width=".8" stroke="var(--red)"/>`).join('')}
  ${Array.from({length:20},(_,i)=>`<path d="M${10+i} ${75+i*2.2}Q84 ${80+i*1.8} 130 ${108+i*2.2}Q182 ${82+i*1.8} ${250-i} ${75+i*2.2}" stroke-width=".95"/>`).join('')}
 </svg></div></div>
 <div class="essay-copy"><p class="prose">${html(data.premise)}</p><blockquote>${html(data.question)}</blockquote>
 ${data.intro.map(([h,t],i)=>`${i?`<h2>${html(h)}</h2>`:''}<p class="prose">${html(t)}</p>`).join('')}
 <div class="essay-actions"><a class="solid" href="#read/14a">Read Socrates</a><button class="link action" data-pick="directory">Browse voices</button></div>
 <h2>Eight conversations</h2><div class="pair-menu">${routes()}</div>
 <h2>About the voices</h2>
 <p class="brief">${html(data.note)}</p><p class="brief">${html(data.note2)}</p>
 <p class="brief">The illustrations are original AI-generated interpretations in the style of historical engravings. Some are symbolic. The periods group related works and can overlap. SEP and IEP refer to the Stanford Encyclopedia of Philosophy and Internet Encyclopedia of Philosophy.</p>
 <footer class="bottom"><a class="colophon" href="#main" aria-label="What are we here for? Back to top"><svg class="ico" aria-hidden="true"><use href="#chair"/></svg>What are we here for?</a><a class="link action" href="#read/1a">Begin with Ptahhotep ${icon('next')}</a></footer></div>
 </article>`
}

function fieldChoices(){
 const choose=pickType.startsWith('swap');
 return `<label class="query">${icon('search')}<input autocomplete="off" id="query" aria-label="Search by name, school or keyword" placeholder="Name, school or keyword" type="search" value="${html(pickQuery.term)}"></label>
 <div class="facets"><label class="era"><select id="period" aria-label="Filter by period"><option value="all">All periods</option>${data.sections.map((s,i)=>`<option value="${i}" ${pickQuery.period==i?'selected':''}>${html(s)}</option>`).join('')}</select>${icon('down')}</label>
 <button id="abc" class="link" aria-label="Order by name" aria-pressed="${pickQuery.sort==='name'}">A–Z</button><button id="liked" aria-pressed="${pickQuery.saved}" class="link">${icon('bookmark')} Saved</button></div>
 <div class="filter-count"><span id="matchCount" role="status"></span><button class="link" id="clean">Clear</button></div>
 <div class="results" id="results"></div>
 ${pickType==='filter'?'<button class="solid" id="apply">Show selected voices</button>':''}${choose?'<p class="subtle chooser-note">Choose a voice to compare with '+html(named.get(two[pickType==='swap0'?1:0]).name)+'.</p>':''}`
}
function populate(align=false){
 let matchesNow=matches(pickQuery),part=pickType,slot=part==='swap0'?0:part==='swap1'?1:-1;
 const selected=slot>=0?two[slot]:current;
 if(slot>=0)matchesNow=matchesNow.filter(r=>r.id!==two[1-slot]);
 $('#clean').hidden=!pickQuery.saved&&!pickQuery.term&&pickQuery.period==='all'&&pickQuery.sort==='period';
 const count=matchesNow.length;
 $('#matchCount').textContent=count+' '+(count===1?'voice':'voices')+(slot<0&&pickQuery.sort==='period'?' in reading order':'');
 $('#results').innerHTML=matchesNow.map(r=>`<button data-result="${r.id}" class="hit" ${selected===r.id?'aria-current="true"':''}>
  <span class="n">${r.num}</span><span class="who">${html(r.name)}<small>${html(r.topic)}</small></span>${saved.has(r.id)?icon('bookmark'):selected===r.id?icon('check'):''}</button>`).join('')||`<p class="unfound">${!saved.size&&pickQuery.saved?'Your reading list is empty. Use the bookmark beside a name to save a voice.':'No matches. Try a shorter name, or clear the filters.'}</p>`;
 if($('#apply')){$('#apply').textContent=`Show ${count} ${count===1?'voice':'voices'}`;$('#apply').disabled=!count}
 $('#abc').setAttribute('aria-pressed',pickQuery.sort==='name');
 $('#liked').setAttribute('aria-pressed',pickQuery.saved);
 $('#results').scrollTop=0;
 const el=$('.hit[aria-current]');
 if(align&&el){
  let first=el;
  while(first.previousElementSibling&&el.offsetTop-first.previousElementSibling.offsetTop<$('#results').clientHeight*.38)first=first.previousElementSibling;
  $('#results').scrollTop=first.offsetTop
 }
}
function newFilters(){return {term:'',period:'all',sort:'period',saved:false}}
function showPanel(type,from){
 const already=panel.open;endPanelMotion();
 if(!already)trigger=from||document.activeElement;
 pickType=type;
 let title,inside,target,library=false;
 switch(type){
  case 'menu':
   title='Explore';inside=`<div class="menu-list">
    <button data-pick="directory">All voices ${icon('list')}</button>
    <button data-mode="timeline">Timeline ${icon('timeline')}</button>
    <button data-mode="map">Influence map ${icon('map')}</button>
    <button data-mode="compare">Compare ${icon('compare')}</button>
    <button data-mode="ages">Four ages</button>
    <button data-mode="essay">Opening essay</button>
    <button data-pick="saved">Saved voices ${icon('books')}</button>
    <button data-pick="settings">Reading settings <span>Aa</span></button></div>`;break;
  case 'connections':
   title='Connections';
   inside=connections(named.get(current));break;
  case 'settings':
   title='Reading settings';
   inside=`<div class="settings"><div><h3>Text size</h3><div class="type-row">${['Small','Standard','Large','Largest'].map((t,i)=>`<button aria-label="${t} text" data-scale="${i}" aria-pressed="${prefs.scale===i}"><span style="font-size:${17+4*i}px">Aa</span>${t}</button>`).join('')}</div></div>
   <div class="sample prose">${html(named.get(current).purpose.split(/(?<=\.) /)[0]||'What is worth living for?')}</div>
   <div class="animation-option"><h3>Page motion</h3><button id="animations" role="switch" aria-checked="${anim()}" aria-label="Enable page motion" ${reduce.matches?'disabled':''}><span></span></button></div>
    ${reduce.matches?'<p class="subtle">Your device prefers reduced motion.</p>':''}
    <button class="solid" data-close>Done</button></div>`;break;
  case 'pairs':title='Eight conversations';inside=`<div class="pair-menu">${routes()}</div>`;break;
  case 'premise':title='Life in the age of AI';inside=`<div class="premise"><p class="prose">${html(data.premise)}</p><blockquote>${html(data.question)}</blockquote><p class="brief">${html(data.note)}</p><a href="#essay" class="link action">Read the opening essay ${icon('next')}</a></div>`;break;
  default:
   library=true;title=({directory:'All voices',filter:'Filter voices',saved:'Saved voices',search:'Search voices'})[type]||'Choose a voice';
   pickQuery=type==='directory'||type==='filter'?{...filters}:newFilters();
   if(type==='saved')pickQuery.saved=true;
   if(type==='directory'&&pickQuery.saved)title='Browse voices';
   inside=fieldChoices();
   target=smallScreen.matches&&type!=='search'?'.close':'#query'
 }
 panel.className=library?'library':type;
 $body.innerHTML=`<div class="drawer-head"><h2 id="panel-title">${title}</h2>
 <button class="close iconbtn" data-close aria-label="Close">${icon('close')}</button></div>${inside}`;
 if(type==='connections')paint($body);
 if(!already){panel.showModal();document.documentElement.classList.add('locked')}
 if(library){
  populate(type!=='search');
  $('#query').oninput=e=>{pickQuery.term=e.target.value;populate()};
  $('#period').onchange=e=>{pickQuery.period=e.target.value;populate()};
  $('#abc').onclick=()=>{pickQuery.sort=pickQuery.sort==='name'?'period':'name';populate()};
  $('#liked').onclick=()=>{pickQuery.saved=!pickQuery.saved;populate();if(type==='saved')$('#panel-title').textContent=pickQuery.saved?'Saved voices':'Browse voices'};
  $('#clean').onclick=()=>{pickQuery=newFilters();$('#query').value='';$('#period').value='all';$('#panel-title').textContent=type.startsWith('swap')?'Choose a voice':type==='filter'?'Filter voices':'All voices';populate();$('#query').focus()};
  if($('#apply'))$('#apply').onclick=()=>{filters={...pickQuery};readView=matches(filters);go('ages/'+age)}
 }
 panel.scrollTop=0;$(target||'.close',panel).focus({preventScroll:true});
 if(target==='#query')$('#query').select();
 if(anim()){
  dialogFx=gsap.timeline();
  if(!already)dialogFx.fromTo(panel,{xPercent:100},{xPercent:0,duration:.43,ease:'power4.out',clearProps:'transform'});
  dialogFx.fromTo($body,{opacity:.2,y:9},{opacity:1,y:0,duration:.32,ease:'power2.out',clearProps:'opacity,transform'},already?0:.11)
 }
}
function closePanel(instant=false){
 if(!panel.open)return;
 endPanelMotion();
 const back=trigger;
 const done=()=>{
  panel.close();document.documentElement.classList.remove('locked');
  if(back?.isConnected)back.focus({preventScroll:true});
  panel.style.transform='';pickType=''
 };
 if(!instant&&anim()){dialogFx=gsap.to(panel,{xPercent:100,duration:.26,ease:'power3.in',onComplete:done})}
 else done()
}
function choose(id){
 if(pickType.startsWith('swap')){
  const i=Number(pickType.at(-1)),pair=[...two];
  pair[i]=id;go('compare/'+pair.join('/'),{swap:i,focus:'[data-pick="swap'+i+'"]'});return
 }
 if(pickType==='filter'){
  // A result inside the age filter previews that voice's full response.
  filters={...pickQuery};readView=matches(filters);
 }else if(pickType==='search'&&pickQuery.period==='all'&&!pickQuery.saved&&pickQuery.sort==='period'){
  resetScope()
 }else{filters={...pickQuery};readView=matches(filters)}
 go('read/'+id)
}
function render(address,opt={}){
 finishFx();
 const previous=mode,[view,x,y]=(address||'essay').split('/');
 mode=['compare','essay','ages','timeline','map'].includes(view)?view:'read';
 document.documentElement.dataset.view=mode;
 route=address;
 const search=$('#utilities [data-pick="search"]');
 const label=mode==='map'?'Find a thinker or school':'Search voices';
 search.setAttribute('aria-label',label);search.title=label+' (/)';
 $main.hidden=mode==='map';
 $mapHost.hidden=mode!=='map';
 let pos=opt.restore?(scrollCache.get(address)||0):0;
 if(mode==='read'){
   current=named.has(x)?x:address?current:'14a';
   if(!readView.some(p=>p.id===current))resetScope();
   opened=new Set(priorOpen.get(current)||[opt.step?pane:'purpose']);
   if(!opt.restore&&(previous==='timeline'||previous==='map'))opened.add('purpose');
   $main.innerHTML=article(named.get(current));renderPager(named.get(current))
 }else if(mode==='map'){
   $main.replaceChildren();
   enterMap(x,y);
 }else if(mode==='timeline'){
   timelineAddress=address;
   HistoryView.mount(named.has(x)?x:'',{restore:!!opt.restore&&scrollCache.has(address),scrollY:pos});
 }else if(mode==='compare'){
   if(x!==y&&named.has(x)&&named.has(y))two=[x,y];
   $main.innerHTML=duo()
 }else if(mode==='ages'){
   if(['0','1','2','3'].includes(x))age=Number(x);
   $main.innerHTML=agesPage()
 }else $main.innerHTML=essay();
 paint($main);$('#modes').querySelectorAll('button').forEach(b=>{
  if(mode===b.dataset.mode)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 });
 document.title=(mode==='read'?named.get(current).name:mode==='map'?'Influence map':mode==='timeline'?'Timeline':mode==='compare'?two.map(k=>named.get(k).name).join(' & '):$('h1',$main).textContent)+' — '+data.title;
 let el=opt.focus?$(opt.focus):null;
 if(mode==='map'&&opt.restore&&mapFocus?.isConnected&&mapFocus.matches('a,button'))el=mapFocus;
 if(!el)el=mode==='map'?$mapHost:$main;
 el.focus({preventScroll:true});
 if(opt.swap!=null&&previous==='compare')pos=opt.scroll||0;
 window.scrollTo({top:pos,behavior:'instant'});
 motion(opt.restore?'restore':opt.first?'opening':opt.swap!=null?'swap':'turn',opt.swap??opt.dir??1);
 mention(document.title)
}
function go(address,opt={}){
 scrollCache.set(route,window.scrollY);opt.scroll=window.scrollY;
 if(panel.open&&pickType==='connections'&&address!==route){
  const origin={id:current,scroll:panel.scrollTop,expanded:!!$('.wider',panel)?.open,
   index:$$('a,button',panel).indexOf(document.activeElement)};
  history.replaceState({...history.state,origin},'');
 }
 if(panel.open)closePanel(true);
 const ref=(mode==='map'||mode==='timeline')&&address.startsWith('read/')?{reference:route}:null;
 if(address!==location.hash.slice(1))history[opt.rail?'replaceState':'pushState'](ref,'','#'+address);
 render(address,opt)
}
history.scrollRestoration='manual';
window.addEventListener('popstate',()=>{
 scrollCache.set(route,window.scrollY);closePanel(true);render(location.hash.slice(1),{restore:true});
 const origin=history.state?.origin;
 if(origin&&mode==='read'&&origin.id===current){
  const {origin:discard,...state}=history.state;
  history.replaceState(state,'');
  showPanel('connections',$('[data-pick="connections"]',$main));endPanelMotion();
  if(origin.expanded)$('.wider',panel).open=true;
  $$('a,button',panel)[origin.index]?.focus({preventScroll:true});
  panel.scrollTop=origin.scroll;
 }
});
function jump(top){window.scrollTo({top,behavior:anim()?'smooth':'instant'})}
function chooseMode(tab){
 if(tab==='read'){if(mode==='read'||mode==='essay')showPanel('directory',$('#allVoices'));else go('read/'+current)}
 if(tab==='map'||tab==='timeline'){
  const dest=tab==='map'?mapAddress:timelineAddress;
  if(mode===tab){closePanel(true);return}
  if(history.state?.reference===dest){closePanel(true);history.back();return}
  go(dest,{restore:scrollCache.has(dest)});return
 }
 if(tab==='ages')go('ages/'+age);
 if(tab==='essay')go('essay');
 if(tab==='compare')go('compare/'+(mode==='read'?pairOf(current):two).join('/'))
}
function openSearch(el){
 if(mode==='map'&&mapIsReady){mapFrame.contentWindow.searchMap();return}
 showPanel('search',el)
}
function onClick(e){
 if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
 const el=e.target.closest('button,a');if(!el)return;
 if(el.hasAttribute('href')&&el.getAttribute('href').startsWith('#')){
  e.preventDefault();
  if(el.hash==='#main'){jump(0);(mode==='map'?$mapHost:$main).focus({preventScroll:true});return}
  if(el.hasAttribute('data-return')&&history.state?.reference===el.hash.slice(1)){history.back();return}
  go(el.hash.slice(1));return;
 }
 const d=el.dataset;
 if(d.close!=null)closePanel();
 else if(d.pick==='search')openSearch(el);
 else if(d.pick)showPanel(d.pick,el);
 else if(d.mode)chooseMode(d.mode);
 else if(d.result)choose(d.result);
 else if(d.save)saveOne(el);
 else if(d.step)step(+d.step);
 else if(d.fold)fold(el);
 else if(d.go)go(d.go);
 else if(d.age!=null)go('ages/'+d.age,{focus:`[data-age="${d.age}"]`});
 else if(d.reset!=null){resetScope();go(mode==='read'?'read/'+current:'ages/'+age)}
 else if(d.top!=null){jump(0);$main.focus({preventScroll:true})}
 else if(d.scale!=null){prefs.scale=+d.scale;applyPrefs();storage.save('prefs',prefs);$$('[data-scale]').forEach(b=>b.setAttribute('aria-pressed',b===el))}
 else if(el.id==='animations'){prefs.motion=!prefs.motion;storage.save('prefs',prefs);el.setAttribute('aria-checked',anim());applyPrefs()}
 else if(d.shuffle!=null){
   const choices=readView.length>1?readView:people,others=choices.filter(p=>p.id!==current);
   go('read/'+others[Math.floor(Math.random()*others.length)].id,{focus:'.random'})
 }
}
document.addEventListener('click',onClick);
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
panel.addEventListener('click',e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)closePanel()});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return;
 if(panel.open){
   if(e.target.id==='query'&&e.key==='Enter'){e.preventDefault();if($('#apply'))$('#apply').click();else $('.hit')?.click()}
   if(e.target.id==='query'&&e.key==='ArrowDown'){e.preventDefault();$('.hit')?.focus()}
   if(e.target.classList.contains('hit')&&['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();
    const b=e.key==='ArrowDown'?e.target.nextElementSibling:(e.target.previousElementSibling||$('#query'));b?.focus()
   }
   return
 }
 if(e.target.matches('input,textarea,select'))return;
 if(e.key==='/'){e.preventDefault();openSearch()}
 if(mode==='read'&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();if(!e.repeat)step(e.key==='ArrowLeft'?-1:1)
 }
});
/*EXPLORE*/
applyPrefs();updateShelf();render(location.hash.slice(1),{first:true});
