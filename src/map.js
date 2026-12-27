"use strict";
const $=s=>document.getElementById(s),{nodes:N,edges:E}=JSON.parse($('data').textContent), all=Object.values(N).sort((a,b)=>a.x-b.x||a.y-b.y);
const links=JSON.parse($('links').textContent),people=JSON.parse($('people').textContent);
const personById=new Map(people.map(p=>[p.id,p]));
const ink={jade:'#077260',saffron:'#bd5d1f',ochre:'#9c660c',blue:'#285f97',teal:'#067776',wine:'#8f4265',red:'#ad3922',slate:'#515b96'};
let X,Y,offset,paths,expanded;
const F=$('field'),S=$('over'),R=$('record'),D=$('reader'),P=$('space'),M=$('network');
const major=new Set('ru bud upa soc pla ari stoa atom epic fal aqui rat emp kant neo chan ved marx prag logic util exist'.split(' '));
const below=new Set('ru bud upa soc ari emp cyn stoa epic hua chan gita aug rush mai pyrr con nie logic exist cap king kyoto ai amb post heg'.split(' '));
const minor=new Set('cyn aug mai rush pess yog hua'.split(' '));
const icon=s=>'<svg class="ic" aria-hidden="true"><use href="#'+s+'"/></svg>';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const name=id=>N[id].label;
const color=id=>ink[N[id].ink];
const labelText={b:'Influence',m:'Indirect influence',c:'Critique',p:'Comparison only',j:'Collaboration',d:'Debate'};
const shared=e=>['p','j','d'].includes(e.kind);
let selected=null,view=null,nav=[],origin=null, zoom=1,W,H,resetW,resetH,ratio=1,fitMode=false;
let hovered=null,allLabels=false;
const mobile=()=>matchMedia('(max-width:850px)').matches;
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||window.parent.anim?.()===false;
let epochs;
const spans=['Before 300 BCE','300 BCE – 600 CE','600 – 1500','1500 – 1800','1800 – 1900','1900 – present'];
const trails=[
 ['Socrates to Aquinas','How did ideas from Athens reach Paris?', 'Plato’s dialogues and Aristotle’s treatises passed through different languages and schools. Follow the routes that meet in Aquinas’s work.','soc pla ari plot aug fal mai rush aqui'],
 ['Buddhism to Zen','How did meditation change in China?', 'Indian traditions of meditation met Chinese ways of thinking about spontaneity. Later, Zen training shaped one of the founding figures of the Kyoto School.','bud mad yog hua dao chan kyoto'],
 ['The Kant debate','What can experience explain?', 'Kant responded to two very different accounts of knowledge. His own arguments then became starting points for rival schools of logic and metaphysics.','rat emp kant heg pess prag logic phen'],
 ['Power and freedom','Who gets to define freedom?', 'Hegel’s account of recognition and the existentialist account of the gaze meet in Fanon’s work on colonialism. Two other lines lead through Marx and Nietzsche.','heg marx crit exist fan nie gene post'],
 ['Virtue and AI','Can old ethics guide new tools?', 'Shannon Vallor brings Confucian, Buddhist and Aristotelian approaches to character together. Each asks what kind of people we become through repeated practice.','ru bud ari ai'],
 ['Machine experience','Could a machine suffer?', 'Follow two questions from the philosophy of mind into AI welfare. What makes an experience conscious? What evidence of suffering would obligate us to act?','mind animal sentience welfare']
].map(([short,title,desc,ids])=>({short,title,desc,ids:ids.split(' ')}));
$('trails').innerHTML=trails.map((t,i)=>'<button data-trail="'+i+'" aria-pressed="false">'+t.short+icon('right')+'</button>').join('');
$('key').insertAdjacentHTML('beforeend','<span class="shared"><svg width="32" height="14" viewBox="0 0 32 14"><path stroke-width="1.6" d="M0 7H32"/></svg>Undirected</span>');
$('gkey').innerHTML=$('key').innerHTML;
$('dots').innerHTML=all.map(n=>'<button class="dot '+(major.has(n.id)?'major ':'')+(minor.has(n.id)?'minor ':'')+(below.has(n.id)?'under':'')+'" id="node-'+n.id+'" style="--c:'+color(n.id)+'" data-id="'+n.id+'" aria-label="'+esc(n.label+' · '+n.date)+'" aria-pressed="false"><span class="anchor"></span><span class="name">'+n.label+'</span></button>').join('');
function pxy(x,y){return [(x+offset)*W/X,y*H/Y]}
// Reuse the overview coordinates. The full edition adds room on both ends
// of the time axis, with extra rows for schools in the intervening periods.
function setScope(full){
 if(expanded===full)return;
 expanded=full;offset=full?196:0;X=full?2406:1520;Y=full?1050:828;
 paths=E.filter(e=>e.a!==e.b&&(full||!e.detail));
 epochs=[0,303+offset,510+offset,780+offset,1018+offset,1211+offset,X];
 $('epochs').innerHTML=spans.map((t,i)=>'<div class="epoch" style="width:'+100*(epochs[i+1]-epochs[i])/X+'%">'+t+'</div>').join('');
 $('branches').setAttribute('aria-pressed',!full);
 $('everyone').setAttribute('aria-pressed',full);
 $('app').classList.toggle('expanded',full);
 for(const n of all){
  const dot=getdot(n.id);
  dot.hidden=!!n.detail&&!full;
  dot.style.setProperty('--x',(n.x+offset)*100/X+'%');
  dot.style.setProperty('--y',n.y*100/Y+'%');
 }
 const mini=$('miniSvg');
 mini.setAttribute('viewBox','0 0 '+X+' '+Y);
 mini.innerHTML=paths.filter(e=>!e.extra).map(e=>'<path d="'+weave(e,0,true)+'" stroke="'+(shared(e)?'#817c72':color(e.a))+'" stroke-width="7" fill="none" />').join('')+
   all.filter(n=>full||!n.detail).map(n=>'<circle cx="'+(n.x+offset)+'" cy="'+n.y+'" r="9" stroke="'+color(n.id)+'" stroke-width="4" fill="white"/>').join('');
}
function weave(e,t=0,small=false){
 const convert=([x,y])=>small?[x+offset,y]:pxy(x,y);
 const a=N[e.a],b=N[e.b];
 if(e.a==='kant'&&e.b==='prag')return 'M'+convert([990,515])+' C'+[[963,337],[938,165],[1115,165]].map(convert).join(' ');
 const points=[[a.x,a.y],...e.via,[b.x,b.y]];
 let p=''; const s=small?1:ratio;
 const off=(i)=> i===0||i===points.length-1?0:t*3.2*s;
 for(let i=1;i<points.length;i++){
  const[x,y]=convert(points[i-1]),[u,v]=convert(points[i]),dx=u-x,dy=v-y;
  const q=off(i-1),r=off(i),step=points.length>2?5.8:Math.min(12,6+Math.abs(dx)/50),bend=Math.min(dx*.27,Math.abs(dy)*.22);
  const spread=(t*step*s),nx=dy===0?0:Math.sign(-dy)*Math.min(1,Math.abs(dy)/Math.max(1,dx));
  const shift=nx*spread;
  const px=x+dx*.36+bend*.53+shift,pu=u-dx*.36-bend*.53+shift;
  if(i===1)p='M'+x+' '+y;
  p+=' C'+px+' '+(y+spread*.86+q*.4)+' '+pu+' '+(v+spread*.86+r*.4)+' '+u+' '+(v+r);
 }
 return p;
}
function renderLines(){
 const f=n=>n.toFixed(2);
 let str=epochs.slice(1,-1).map(x=>'<path stroke="#c5bdae" stroke-dasharray="1 6" d="M'+x*W/X+' 0V'+H+'"/>').join('');
 for(const e of paths){
 let s=ratio,c=color(e.a),v=weave(e),line='';
 const typ=e.kind;
 if(shared(e)){
  c='#817c72';
  line='<path stroke-width="'+f(1.9*s)+'" d="'+v+'"/>';
 }else if(typ==='b'){
  for(let j=-3;j<=3;j++){
    line+='<path stroke-width="'+f((j===0?2.15:1.12)*s)+'" d="'+weave(e,j*.84)+'"/>';
  }
 }else if(typ==='m'){
  for(let j=-1;j<=1;j++)line+='<path stroke-width="'+f(2.2*s)+'" stroke-dasharray="'+.4*s+' '+5*s+'" d="'+weave(e,j*.91)+'"/>';
 }else{
  line='<path stroke-width="'+f(3.5*s)+'" stroke-dasharray="'+8.1*s+' '+6.7*s+'" d="'+v+'"/>';
 }
 // Keep long-range links faint until a reader isolates the connection.
 const trace=e.detail&&e.extra?'<path class="trace" stroke="'+c+'" stroke-width="'+f(s*1.3)+'" '+(typ==='c'?'stroke-dasharray="6 5"':typ==='m'?'stroke-dasharray="1 5"':'')+' d="'+v+'"/>':'';
 str+='<g id="e'+e.id+'" class="edge'+(e.extra?(trace?' distant':' extra'):'')+'" data-e="'+e.id+'">'+trace+'<path class="eraser" stroke="var(--paper)" stroke-width="'+f(s*(typ==='b'?15:7.7))+'" d="'+v+'"/><g class="paint" stroke="'+c+'">'+line+'</g><path class="seek" d="'+v+'"/></g>';
 }
 M.innerHTML=str;
 for(const e of paths){
   if(shared(e))continue;
   const parent=$('e'+e.id),mid=parent.querySelector('.seek'),l=mid.getTotalLength(),pos=mid.getPointAtLength(.61*l),t=mid.getPointAtLength(.61*l+1);
   const theta=Math.atan2(t.y-pos.y,t.x-pos.x)*180/Math.PI;
   parent.insertAdjacentHTML('beforeend','<g transform="translate('+pos.x+' '+pos.y+') rotate('+theta+') scale('+Math.max(.75,Math.min(1.2,ratio))+')" class="extent"><path stroke="var(--paper)" stroke-width="3.2" stroke-linejoin="round" fill="'+color(e.a)+'" d="M-6 -7L7 0L-6 7L-3 0Z"/></g>')
 }
 update();
}
const getdot=k=>$('node-'+k);
function nearby(k){let links=paths.filter(e=>e.a===k||e.b===k);return{ids:new Set([k,...links.flatMap(e=>[e.a,e.b])]),links}}
function group(v){
 if(!v)return null;
 if(v.type==='node')return nearby(v.value);
 if(v.type==='edge'){const e=E[v.value];return{ids:new Set([e.a,e.b]),links:[e]}}
 const ids=new Set(trails[v.value].ids);
 return{ids,links:paths.filter(e=>ids.has(e.a)&&ids.has(e.b))}
}
function update(){
 $('hint').textContent=view?'Choose a name to read an imagined reply.':expanded?'Drag to explore. Select a circle to see its voices.':'Select a school or a line to explore its connections.';
 const g=group(view),h=group(hovered),set=new Set(g?.links||[]),bright=new Set(h?.links||[]);
 for(const n of all){
   const dot=getdot(n.id),pick=selected===n.id,active=g&&g.ids.has(n.id),hot=h&&h.ids.has(n.id);
   dot.classList.toggle('on',pick);dot.classList.toggle('faint',!!(g&&!active&&!hot));dot.classList.toggle('lit',!!hot||!!active);
   dot.setAttribute('aria-pressed',pick);
 }
 for(const e of paths){
   let el=$('e'+e.id);if(!el)continue;
   const active=set.has(e),hot=bright.has(e);
   el.classList.toggle('low',!!g&&!active&&!hot);el.classList.toggle('on',active||hot);el.classList.toggle('hot',hot);
 }
 if(hovered?.type==='edge')$('hint').textContent=labelText[E[hovered.value].kind]+' · '+E[hovered.value].people;
 else if(hovered?.type==='node')$('hint').textContent=N[hovered.value].people;
 document.querySelectorAll('[data-trail]').forEach((el,i)=>el.setAttribute('aria-pressed',view?.type==='trail'&&view.value===i));
}
function size(){
 const w=S.clientWidth,h=S.clientHeight-$('epochs').offsetHeight;if(w<1||h<1)return;
 if(mobile())fitMode=false;
 const screenW=$('app').clientWidth,screenH=$('app').clientHeight-$('epochs').offsetHeight-$('bar').offsetHeight;
 resetW=Math.max(mobile()?1370:1140,screenW);
 resetH=mobile()?Math.max(546,Math.min(innerHeight-(innerWidth<=680?216:238),850)):Math.max(466,screenH);
 if(expanded){resetW=Math.max(X*1.14,screenW);resetH=Math.max(Y*1.14,screenH)}
 W=fitMode?w:Math.max(w,resetW*zoom);
 H=fitMode?h:Math.max(h,resetH*zoom);
 ratio=Math.min(W/X,H/Y);
 const scale=expanded?Math.min(1.6,ratio*.92):fitMode?ratio:Math.max(.75,Math.min(.82,H/669),Math.min(1.6,ratio*1.085));
 const label=fitMode?16*scale:Math.max(12,Math.min(26,16*scale,16.6*W/X));
 F.style.width=W+'px';F.style.height=(H+$('epochs').offsetHeight)+'px';
 F.style.setProperty('--fs',label+'px');F.style.setProperty('--diam',Math.min(26,Math.max(7,scale*16.5))+'px');
 F.style.setProperty('--ratio',scale);F.classList.toggle('dense',allLabels||mobile()&&zoom>1.08);$('labelBtn').setAttribute('aria-pressed',allLabels);
 F.classList.toggle('compact',H<600);
 F.style.setProperty('--epochSize',Math.min(15,W/(expanded?118:83))+'px');
 $('normal').textContent=Math.round((fitMode?W/resetW:zoom)*100)+'%';
 $('in').disabled=!fitMode&&zoom>=2.5;$('out').disabled=fitMode||W<=w+1&&H<=h+1||zoom<=(mobile()?.85:.9);
 $('fitBtn').setAttribute('aria-pressed',fitMode);
 $('fitBtn').title=mobile()?'Jump to a period':fitMode?'Restore reading size':'Fit whole map';$('fitBtn').setAttribute('aria-label',$('fitBtn').title);
 renderLines();syncMini()
}
function move(x,y,instant=false){
 S.scrollTo({left:x,top:y,behavior:instant||reduce()?'instant':'smooth'});
}
function center(k,instant=false){
 if(!N[k])return;
 const [x,y]=pxy(N[k].x,N[k].y);
 move(x-S.clientWidth/2,y-(S.clientHeight-$('epochs').offsetHeight)/2,instant)
}
function zoomTo(value,at=null){
 const [lx,ly]=at||[S.clientWidth*.5,(S.clientHeight-$('epochs').offsetHeight)*.5],cx=(S.scrollLeft+lx)/W,cy=(S.scrollTop+ly)/H;
 fitMode=value==='fit';zoom=fitMode?1:Math.min(2.5,Math.max(mobile()?.85:.90,value));size();
 if(selected&&!at)center(selected,true);else move(cx*W-lx,cy*H-ly,true)
}
function doZoom(dir){zoomTo(fitMode?1:Math.round(zoom*(dir>0?1.23:1/1.23)*100)/100)}
$('in').onclick=()=>doZoom(1);$('out').onclick=()=>doZoom(-1);$('normal').onclick=()=>zoomTo(1);$('fitBtn').onclick=()=>{
 if(mobile()){openMini();return}
 zoomTo(fitMode?1:'fit')
};
$('labelBtn').onclick=()=>{allLabels=!allLabels;size()};
function openMini(){
 const d=$('miniNav');
 d.querySelector('.tiny').innerHTML='<svg viewBox="0 0 '+X+' '+Y+'" aria-hidden="true">'+$('miniSvg').innerHTML+'</svg>';
 $('eraChoices').innerHTML=spans.map((v,i)=>'<button data-era="'+i+'">'+v+icon('right')+'</button>').join('');
 d.querySelector('.tiny').onclick=e=>{let r=d.querySelector('.tiny svg').getBoundingClientRect();d.close();move((e.clientX-r.x)*W/r.width-S.clientWidth/2,(e.clientY-r.y)*H/r.height-S.clientHeight/2)};
 $('eraChoices').onclick=ev=>{let b=ev.target.closest('button');if(!b)return;let i=Number(b.dataset.era);d.close();move((epochs[i]+epochs[i+1])*W/2/X-S.clientWidth/2,0)};
 d.showModal();d.scrollTop=0
}
const mini=$('mini'),cursor=$('window');
function syncMini(){
 cursor.style.left=(S.scrollLeft*100/W)+'%';cursor.style.top=(S.scrollTop*100/H)+'%';cursor.style.width=Math.min(S.clientWidth*100/W,100)+'%';cursor.style.height=Math.min(100,(S.clientHeight-$('epochs').offsetHeight)*100/H)+'%';
 $('prevEra').disabled=S.scrollLeft<3;$('nextEra').disabled=S.scrollLeft+S.clientWidth>=W-3;
}
$('periods').innerHTML='<button id="prevEra" aria-label="Earlier period">'+icon('left')+'</button><button id="nextEra" aria-label="Later period">'+icon('right')+'</button>';
$('prevEra').onclick=()=>move(S.scrollLeft-S.clientWidth*.8,S.scrollTop);$('nextEra').onclick=()=>move(S.scrollLeft+S.clientWidth*.8,S.scrollTop);
S.addEventListener('scroll',syncMini,{passive:true});
function panMini(ev){const box=mini.getBoundingClientRect();move((ev.clientX-box.left)*W/box.width-S.clientWidth/2,(ev.clientY-box.top)*H/box.height-S.clientHeight/2,true)}
mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);panMini(e)};mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))panMini(e)};
function source(u,txt=''){
 const host=new URL(u).hostname,src=host.includes('stanford')?(host.startsWith('plato')?'SEP':'Stanford'):host.includes('utm.edu')?'IEP':host.includes('ed.ac.uk')?'Edinburgh':host.includes('sotozen')?'Sōtō Zen':host.includes('gandhi')?'Gandhi':host.includes('cambridge')?'Cambridge':host.includes('purdue')?'Purdue':host.includes('columbia')?'Columbia':host.includes('newadvent')?'Summa':host;
 return '<a class="source" href="'+u+'" target="_blank" rel="noopener noreferrer">'+(txt||'Source')+' · '+src+icon('upRight')+'</a>'
}
// Match full names before surnames. Preserve accents, source wording and possessives.
const namePattern=new RegExp('(?<![\\p{L}\\p{M}])(?:'+Object.keys(links.names)
 .sort((a,b)=>b.length-a.length)
 .map(s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\p{M}])','gu');

function namedIds(text){
 return [...new Set(Array.from(text.matchAll(namePattern),m=>links.names[m[0]]))];
}
const members=Object.fromEntries(all.map(n=>[n.id,namedIds(n.people)]));
function edgeIds(id){
 const {from,to,via}=links.edges[id];
 return [...new Set([...from,...via,...to])];
}
// A thinker may be mentioned by several schools or just in one explanation.
function locationFor(id){
 const primary=all.filter(n=>members[n.id].includes(id));
 const n=primary.find(n=>members[n.id].length===1)||primary[0];
 if(n)return {type:'node',value:n.id};
 const edge=E.find(e=>edgeIds(e.id).includes(id));
 if(edge)return {type:'edge',value:edge.id};
 const related=all.find(n=>links.nodes[n.id].includes(id));
 return related?{type:'node',value:related.id}:null;
}

function routeLink(path,content,title,cls=''){
 return '<a href="#'+path+'" target="_top" data-route="'+path+'" class="'+cls+'" aria-label="'+esc(title)+'" title="'+esc(title)+'">'+content+'</a>';
}
function answer(id,label,cls='person'){
 return routeLink('read/'+id,label,'Read imagined answers in the voice of '+personById.get(id).name,cls);
}
function linked(text){
 let html='',offset=0;
 for(const match of text.matchAll(namePattern)){
  html+=esc(text.slice(offset,match.index))+answer(links.names[match[0]],esc(match[0]));
  offset=match.index+match[0].length;
 }
 return html+esc(text.slice(offset));
}
function answers(ids,heading='Read imagined answers'){
 if(!ids.length)return '';
 return '<div class="answers"><h3>'+heading+'</h3>'+ids.map(id=>{
  const p=personById.get(id);
  const read=answer(id,'<span>'+esc(p.name)+'</span>'+icon('right'),'read-link');
  const era=routeLink('timeline/'+id,'Timeline','Find '+p.name+' on the timeline','era-link');
  return '<div class="answer-row">'+read+era+'</div>';
 }).join('')+'</div>';
}
function step(k,txt=''){
 return '<button class="step" data-go="'+k+'" style="--c:'+color(k)+'"><i></i>'+esc(txt||name(k))+icon('right')+'</button>';
}
function schoolButton(id,arrow=true){
 return '<button class="from" style="--c:'+color(id)+'" data-go="'+id+'">'+esc(name(id))+(arrow?icon('right'):'')+'</button>';
}
function eventMarkup(e,top=''){
 const sources=e.url2?source(e.url,'Source 1')+source(e.url2,'Source 2'):source(e.url);
 return '<div class="event">'+top+'<p class="actors">'+linked(e.people)+'</p><p>'+linked(e.desc)+'</p><span class="kind">'+labelText[e.kind]+'</span>'+sources+'</div>';
}
function paintRecord(v){
 let html='',title='',tone='var(--ink)';
 if(v.type==='node'){
  const k=v.value,n=N[k];
  title=n.label;tone=color(k);
  const related=links.nodes[k].filter(id=>!members[k].includes(id));
  const heading=k==='gita'?'Read answers from the dialogue figures':'Read imagined answers';
  html='<h2>'+esc(title)+'</h2><p class="when">'+esc(n.date)+'</p>'+answers(members[k],heading);
  html+='<p class="prose">'+linked(n.desc)+'</p><div class="bib">'+n.refs.map((u,i)=>source(u,n.refs.length>1?'Reading '+(i+1):'Read more')).join('')+'</div>';
  html+=answers(related,'Related voices');
  const before=E.filter(e=>e.b===k&&e.a!==k&&!shared(e));
  const inside=E.filter(e=>e.a===k&&e.b===k);
  const after=E.filter(e=>e.a===k&&e.b!==k&&!shared(e));
  const peers=E.filter(e=>e.a!==e.b&&(e.a===k||e.b===k)&&shared(e));
  if(!expanded&&[...before,...after,...peers].some(e=>e.detail))
   html+='<button class="start" data-expand>Show all connections on map'+icon('right')+'</button>';
  for(const [label,list] of [['Influenced by',before],['Within this group',inside],['Later responses',after],['Debates & collaborations',peers.filter(e=>e.kind!=='p')],['Shared questions',peers.filter(e=>e.kind==='p')]]){
   if(!list.length)continue;
   html+='<h3>'+label+'</h3>';
   for(const e of list){
    const other=k===e.b?e.a:e.b;
    html+=eventMarkup(e,other===k?'':schoolButton(other,!shared(e)));
   }
  }
 }else if(v.type==='edge'){
  const e=E[v.value];tone=color(e.a);
  const internal=e.a===e.b;
  title=internal?name(e.a):name(e.a)+(shared(e)?' and ':' to ')+name(e.b);
  html='<h2>'+esc(title)+'</h2>'+eventMarkup(e);
  const ids=edgeIds(e.id);
  if(ids.length)html+=answers(ids);
  else html+=answers([...new Set([...members[e.a],...members[e.b]])],'Read voices from these traditions');
  html+='<h3>'+(internal?'Explore the tradition':'Explore both ends')+'</h3>'+step(e.a)+(internal?'':step(e.b));
 }else{
  const t=trails[v.value];title=t.title;
  html='<h2>'+esc(title)+'</h2><p class="prose">'+linked(t.desc)+'</p>';
  html+='<button class="start" data-go="'+t.ids[0]+'">Start with '+esc(name(t.ids[0]))+icon('right')+'</button>';
  const connections=group(v).links.sort((a,b)=>N[a.b].x-N[b.b].x);
  for(const e of connections){
   html+=eventMarkup(e,'<div class="pair">'+schoolButton(e.a,false)+(shared(e)?' · ':icon('right'))+schoolButton(e.b,false)+'</div>');
  }
 }
 R.style.setProperty('--tone',tone);R.innerHTML=html;R.scrollTop=0;$('live').textContent=title;
 $('back').querySelector('span').textContent=nav.length?'Back':mobile()?'Full map':'All branches';
}
function requiresFull(v){
 if(!v)return false;
 return v.type==='node'?!!N[v.value].detail:v.type==='edge'?!!E[v.value].detail:trails[v.value].ids.some(id=>N[id].detail);
}
function changeScope(full){
 if(full===expanded)return;
 if(!full&&requiresFull(view))closeDetails();
 const keep=selected;
 setScope(full);
 zoom=1;fitMode=false;hovered=null;
 if(origin)Object.assign(origin,{x:0,y:0,zoom,fitMode,expanded});
 if(view)paintRecord(view);
 size();
 if(keep)center(keep,true);else move(0,0,true);
 if(!view)window.parent.mapSelected(expanded?'all':'','');
}
$('branches').onclick=()=>changeScope(false);
$('everyone').onclick=()=>changeScope(true);
function show(v,push=false,restore=null){
 if(view?.type==='trail'&&v.type!=='trail'){zoom=origin.zoom;fitMode=origin.fitMode}
 if(!view)origin={x:S.scrollLeft,y:S.scrollTop,zoom,fitMode,expanded,focus:document.activeElement};
 if(push&&view)nav.push({v:view,scroll:R.scrollTop,expanded,focus:document.activeElement.dataset.go});else if(!push&&!restore)nav=[];
 if(restore)setScope(restore.expanded);
 if(requiresFull(v)&&!expanded){setScope(true);zoom=1;fitMode=false}
 selected=v.type==='node'?v.value:null;view=v;hovered=null;
 D.hidden=false;paintRecord(v);
 if(mobile()&&fitMode)fitMode=false;
 size();
 const mid=selected||(v.type==='edge'?E[v.value].b:trails[v.value].ids[0]);
 if(v.type==='trail'&&!expanded&&!mobile()&&S.clientWidth>=970){fitMode=true;size()}
 else center(mid,true);
 if(!reduce())R.animate([{opacity:.48,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.15,.78,.2,1)'});
 if(restore){R.scrollTop=restore.scroll;let dest=R.querySelector('[data-go="'+restore.focus+'"]');(dest||$('back')).focus({preventScroll:true})}
 else $('back').focus({preventScroll:true});
 window.parent.mapSelected(v.type,v.value);
}
let restoring=false;function closeDetails(){
 if(!view)return;
 const old=origin;selected=view=hovered=origin=null;nav=[];D.hidden=true;
 setScope(old.expanded);zoom=old.zoom;fitMode=old.fitMode;size();move(old.x,old.y,true);
 restoring=true;if(old.focus&&old.focus.isConnected)old.focus.focus({preventScroll:true});restoring=false;
 $('live').textContent=expanded?'All 196 voices':'Main branches';window.parent.mapSelected(expanded?'all':'','');
}
$('back').onclick=()=>{let prev=nav.pop();if(prev)show(prev.v,false,prev);else closeDetails()};
$('close').onclick=closeDetails;
R.onclick=e=>{
 if(e.target.closest('[data-expand]')){changeScope(true);$('back').focus({preventScroll:true});return}
 const btn=e.target.closest('[data-go]');if(btn)show({type:'node',value:btn.dataset.go},true)
};
$('trails').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;let value=Number(b.dataset.trail);if(view?.type==='trail'&&view.value===value)closeDetails();else show({type:'trail',value})};
function at(t){const b=t.closest('.dot'),p=t.closest('.edge');return b?{type:'node',value:b.dataset.id}:p?{type:'edge',value:Number(p.dataset.e)}:null}
let drag=null,ignoreClick=false;
S.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.pointerType==='touch')return;
 ignoreClick=false;drag={x:e.clientX,y:e.clientY,s:S.scrollLeft,t:S.scrollTop}
});
window.addEventListener('pointermove',e=>{if(!drag)return;
 const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
 if(Math.hypot(dx,dy)>6){S.classList.add('drag');ignoreClick=true;move(drag.s+dx,drag.t+dy,true)}
});
function stopDrag(){drag=null;S.classList.remove('drag');if(ignoreClick)setTimeout(()=>ignoreClick=false,70)}
window.addEventListener('pointerup',stopDrag);window.addEventListener('pointercancel',stopDrag);
P.onclick=e=>{
 if(ignoreClick)return;
 const pick=at(e.target);
 if(pick){if(view?.type===pick.type&&view?.value===pick.value)closeDetails();else show(pick,!!view)}
 else if(view)closeDetails()
};
function setHover(pick){if(pick?.type===hovered?.type&&pick?.value===hovered?.value)return;hovered=pick;update()}
P.onpointermove=e=>{if(e.pointerType!=='touch'&&!drag)setHover(at(e.target))};P.onpointerleave=()=>setHover(null);
P.onfocusin=e=>{let p=at(e.target);if(!p)return;setHover(p);if(e.target.matches(':focus-visible')&&!view&&!restoring){
 const r=e.target.getBoundingClientRect(),s=S.getBoundingClientRect();if(r.left<s.left+65||r.right>s.right-65||r.top<s.top+75||r.bottom>s.bottom-40)center(p.value,true)
}};
P.onfocusout=()=>setHover(null);
const Q=$('query'),qbox=$('search'),G=$('guide');
const normal=s=>s.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[.’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const also={dao:'lao tzu taoism zhuang zhou chuang tzu',ru:'mengzi kongzi kong fuzi',pla:'academy',rat:'cartesian descartes dualism',bud:'buddha buddhism',upa:'upanishads upanishad',kyoto:'kitaro nishida',ved:'shankara sankara ramanuja advaita',mad:'nagarjuna nagarjun',amb:'ambedkar buddhism caste',king:'mlk nonviolence',fal:'islamic arabic avicenna ibn sina al ghazali',rush:'averroes ibn rushd',emp:'british empiricism',kant:'deontology transcendental idealism',aqui:'aquinas medieval thomism scholastics',pess:'schopenhauer',marx:'socialism dialectical materialism communism',logic:'analytical',fan:'anti colonialism negritude',gene:'poststructuralism',ai:'artificial intelligence ethics',raw:'liberalism liberal egalitarianism',soc:'socratic method',con:'political philosophy democracy'};
// Offer both destinations for a name. A school opens the map, a name opens its answers.
const aliases=new Map(people.map(p=>[p.id,[normal(p.alias||'')]]));
for(const [label,id] of Object.entries(links.names))aliases.get(id).push(normal(label));
const corpus=all.map(n=>({
 n,
 base:normal([n.label,n.people,also[n.id]||'',...links.nodes[n.id].map(id=>personById.get(id).name)].join(' ')),
 other:normal(n.desc+' '+E.filter(e=>e.a===n.id&&e.b===n.id).map(e=>e.people).join(' '))
}));
let matches=[],idx=0;
function find(){
 const q=normal(Q.value),parts=q.split(' ');idx=0;
 const includes=haystack=>parts.every(w=>w.length<3?(' '+haystack+' ').includes(' '+w+' '):haystack.includes(w));
 const voices=q?people.filter(p=>includes(aliases.get(p.id).join(' ')))
  .sort((a,b)=>+aliases.get(b.id).includes(q)-+aliases.get(a.id).includes(q)):[];
 const nodes=q?corpus.filter(z=>includes(z.base+' '+z.other))
  .sort((a,b)=>+b.base.includes(q)-+a.base.includes(q)).map(z=>z.n)
  :['pla','chan','aqui','kant','prag','ai'].map(k=>N[k]);
 // Intermediaries who appear only on one strand still get a map destination.
 const connections=new Set();
 for(const p of voices){
  const loc=locationFor(p.id);
  if(loc?.type==='edge')connections.add(loc.value);
  else if(loc&&!nodes.includes(N[loc.value]))nodes.push(N[loc.value]);
 }
 let html='';
 if(voices.length){
  html+='<p>Voices</p>';
  for(const p of voices){
   const content='<span><b>'+esc(p.name)+'</b><small>'+esc(p.topic)+'</small></span>'+icon('right');
   const loc=locationFor(p.id);
   const pin='<button class="era-link pin" data-'+(loc.type==='node'?'go':'edge')+'="'+loc.value+'" aria-label="Find '+esc(p.name)+' on the map">Map</button>';
   html+='<div class="voice-match">'+answer(p.id,content,'choice voice')+pin+
    routeLink('timeline/'+p.id,'Timeline','Find '+p.name+' on the timeline','era-link')+'</div>';
  }
 }
 if(nodes.length||connections.size){
  html+='<p>'+(q?'Explore the map':'Try a starting point')+'</p>';
  for(const id of connections){
   const e=E[id];
   html+='<button data-edge="'+id+'" class="choice place" style="--tone:'+color(e.a)+'"><span><b>'+esc(e.people)+'</b><small>'+esc(name(e.a))+(e.a!==e.b?' → '+esc(name(e.b)):'')+'</small></span></button>';
  }
  for(const n of nodes){
   html+='<button data-go="'+n.id+'" class="choice place" style="--tone:'+color(n.id)+'"><span><b>'+esc(n.label)+'</b><small>'+esc(n.date)+'</small></span></button>';
  }
 }
 $('matches').innerHTML=html||'<p>No match. Try a surname, “Zen” or “ethics”.</p>';
 matches=Array.from($('matches').querySelectorAll('.choice'));
 matches[0]?.classList.add('active');
 qbox.scrollTop=0;
}
function search(query=''){
 Q.value=query;find();qbox.showModal();Q.focus();
}
window.searchMap=()=>search();
$('searchBtn').onclick=()=>search();Q.oninput=find;
$('matches').onclick=e=>{
 const item=e.target.closest('button');
 if(!item)return;
 qbox.close();
 const {go,edge}=item.dataset;
 show(go?{type:'node',value:go}:{type:'edge',value:Number(edge)},!!view);
};
Q.onkeydown=e=>{
 if(!matches.length)return;
 if(e.key==='Enter'){e.preventDefault();matches[idx].click();return}
 if(!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();matches[idx].classList.remove('active');
 idx=(idx+(e.key==='ArrowUp'?-1:1)+matches.length)%matches.length;
 matches[idx].classList.add('active');
 matches[idx].scrollIntoView({block:'nearest'});
};
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-route]');
 if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 if(qbox.open)qbox.close();
 window.parent.openFromMap(link.dataset.route);
});
$('guideBtn').onclick=()=>{G.showModal();G.scrollTop=0};
for(const d of [qbox,G,$('miniNav')]){
 d.querySelector('[data-dismiss]').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target!==d)return;let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()})
}
$('readTl').onclick=()=>{G.close();window.parent.openFromMap('timeline')};
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||qbox.open||G.open||$('miniNav').open||$('app').hidden)return;
 if(e.key==='/'){e.preventDefault();search()}
 else if(e.key==='Escape')closeDetails();
 else if(e.key==='+'||e.key==='=')doZoom(1);
 else if(e.key==='-')doZoom(-1);
 else if(e.key==='0')zoomTo(1);
});
// An iframe that the reader temporarily hides must keep its pan and zoom on return.
let timer,lastWidth=innerWidth,lastHeight=innerHeight;
window.addEventListener('resize',()=>{
 cancelAnimationFrame(timer);
 timer=requestAnimationFrame(()=>{
  if(!S.clientWidth||!S.clientHeight||lastWidth===innerWidth&&lastHeight===innerHeight)return;
  lastWidth=innerWidth;lastHeight=innerHeight;
  size();if(selected)center(selected,true);
 });
});
window.showMap=(kind,value)=>{
 for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
 if(!kind||kind==='all'){closeDetails();changeScope(kind==='all');return}
 let target;
 if(kind==='person'){
  target=locationFor(value);
  if(!target&&personById.has(value)){
   search(personById.get(value).name);
   return;
  }
 }else if(kind==='node'&&Object.hasOwn(N,value))target={type:kind,value};
 else if(kind==='edge'&&E[Number(value)])target={type:kind,value:Number(value)};
 else if(kind==='trail'&&trails[Number(value)])target={type:kind,value:Number(value)};
 if(!target)return;
 if(view?.type!==target.type||view?.value!==target.value)show(target);
 else if(kind==='person')window.parent.mapSelected(target.type,target.value);
};
setScope(false);size();document.fonts.ready.then(size);
window.parent.mapReady();
