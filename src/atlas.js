// Keep editorial comparisons and shared work out of the influence lists.
const chronology=JSON.parse($('#chronology').textContent);
const graph=JSON.parse($('#graph').textContent);
const registry=JSON.parse($('#registry').textContent);
const $mapHost=$('#mapHost');
let timelineAddress='timeline',mapAddress='map',mapFrame,mapIsReady=false,shownMap='',mapFocus;
const byVoice=new Map(people.map(p=>[p.id,{schools:[],incoming:[],outgoing:[],mutual:[],p:[],j:[],d:[],mentioned:[],related:[]}]));
const kinds={m:'Indirect influence',c:'Critique',p:'Comparison',j:'Collaboration',d:'Debate'};
for(const [key,ids] of Object.entries(registry.nodes)){
 for(const id of ids)byVoice.get(id).schools.push(key)
}
byVoice.get('70a').schools.sort((a,b)=>Number(b==='kant')-Number(a==='kant'));
for(const e of graph.edges){
 const {from,to,via}=registry.edges[e.id];
 const ids=new Set([...from,...to,...via,...registry.nodes[e.a],...registry.nodes[e.b]]);
 for(const id of ids){
  let group=from.includes(id)?'outgoing':to.includes(id)?'incoming':via.includes(id)?'mentioned':'related';
  if(['incoming','outgoing'].includes(group)&&['p','j','d'].includes(e.kind))group=e.kind;
  if(group!=='related'&&e.people.includes('↔'))group='mutual';
  byVoice.get(id)[group].push(e);
 }
}
function contextLinks(p){
 const ref=history.state?.reference||'';
 const back=ref.startsWith('map')||ref.startsWith('timeline');
 const label=ref.startsWith('map')?'Back to map':'Back to timeline';
 return `<div class="crosslinks">
   ${back?`<a class="link" href="#${html(ref)}" data-return>${icon('prev')}${label}</a>`:''}
   ${ref.startsWith('timeline')?'':`<a class="link" href="#timeline/${p.id}" title="Find ${html(p.name)} on the timeline">${icon('timeline')}Timeline</a>`}
   <button class="link" data-pick="connections" aria-haspopup="dialog">${icon('map')}Connections</button>
  </div>`
}
function schoolLink(key){
 return `<a href="#map/node/${key}" class="link action" title="Find this tradition on the map">${icon('map')}${html(graph.nodes[key].label)}</a>`
}
// Match an entire name, including accented or hyphenated parts, before a
// shorter alias. School-level and text-level endpoints retain their wording.
const nameTokens=new RegExp('(?<![\\p{L}\\p{N}-])('+Object.keys(registry.names)
 .sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\p{N}-])','gu');
function withNames(text,id,seen){
 return text.split(nameTokens).map((s,i)=>{
  if(i%2===0)return html(s);
  const key=registry.names[s];
  seen.add(key);
  if(key===id)return `<strong>${html(s)}</strong>`;
  return `<a href="#read/${key}" title="Read ${html(named.get(key).name)}">${html(s)}</a>`
 }).join('')
}
function connectionRow(e,p){
 const r=registry.edges[e.id],seen=new Set();
 const actors=withNames(e.people,p.id,seen),description=withNames(e.desc,p.id,seen);
 const other=[...new Set([...r.from,...r.via,...r.to])].filter(id=>id!==p.id);
 const missing=other.filter(id=>!seen.has(id));
 const compare=other.length===1&&[...r.from,...r.to,...r.via].includes(p.id);
 return `<article class="influence" data-relation="${e.id}">
   <h4>${actors}${e.kind==='b'?'':` <small>${kinds[e.kind]}</small>`}</h4>
   <p>${description}</p>
   ${missing.length?`<p class="other-names">${missing.map(id=>`<a href="#read/${id}">${html(named.get(id).name)}</a>`).join(' · ')}</p>`:''}
   <div class="relation-links">
    <a class="link action" href="#map/edge/${e.id}">${icon('map')}View on map</a>
    ${compare?`<a class="link" href="#compare/${p.id}/${other[0]}">${icon('compare')}Compare</a>`:''}
    ${[e.url,e.url2].filter(Boolean).map((url,i)=>`<a class="link" href="${html(url)}" target="_blank" rel="noopener noreferrer">Source${e.url2?' '+(i+1):''} ${icon('external')}</a>`).join('')}
   </div>
  </article>`
}
function connections(p){
 const rec=byVoice.get(p.id);
 const groups=[['Earlier influences','incoming'],['Mutual influence','mutual'],['Later responses','outgoing'],['Collaborations','j'],['Debates','d'],['Shared questions','p'],['Also mentioned in','mentioned']];
 const personal=groups.some(([,key])=>rec[key].length);
 const overview=`<div class="connection-subject">${mini(p)}<div><h3>${html(p.name)}</h3>
   <div>${rec.schools.map(schoolLink).join('')||`<a href="#timeline/${p.id}" class="link">${icon('timeline')}View on timeline</a>`}</div>
  </div></div>`;
 const rows=lst=>lst.map(e=>connectionRow(e,p)).join('');
 const extra=rec.related.length?`<section class="relation-group"><h3>School connections</h3>
  <p class="brief">These links concern a wider tradition. They don’t establish a personal influence on or by ${html(p.name)}.</p>
  ${rows(rec.related)}</section>`:'';
 const content=groups.filter(([,key])=>rec[key].length)
  .map(([title,key])=>`<section class="relation-group"><h3>${title}</h3>${key==='p'?'<p class="brief">These readings invite comparison. They make no claim of historical influence.</p>':''}${rows(rec[key])}</section>`).join('');
 return overview+content+(personal&&extra?`<details class="wider"><summary>More from these schools (${rec.related.length})</summary>${extra}</details>`:extra)
 +`<div class="connection-foot"><a class="link action" href="#timeline/${p.id}">${icon('timeline')}Timeline</a>
 <button class="link" data-mode="map">Influence map ${icon('next')}</button></div>`
}

// The map has its own SVG viewport and details stack. Mount it once on
// demand, then leave the viewport intact while a voice or a pairing is open.
function enterMap(kind='',value=''){
 mapAddress=route;
 if(!mapFrame){
  mapFrame=document.createElement('iframe');
  mapFrame.title='Schools, philosophers and their influences';
  mapFrame.srcdoc=JSON.parse($('#mapSource').textContent);
  $mapHost.append(mapFrame);
 }else if(mapIsReady&&mapAddress!==shownMap){
  mapFocus=null;
  shownMap=mapAddress;
  mapFrame.contentWindow.showMap(kind,value);
 }
}
window.mapReady=()=>{
 mapIsReady=true;
 if(mode==='map'){
  const [,kind='',value='']=mapAddress.split('/');
  shownMap=mapAddress;
  if(kind)mapFrame.contentWindow.showMap(kind,value);
 }
};
window.mapSelected=(kind,value)=>{
 if(mode!=='map'||!mapIsReady)return;
 const key=String(value);
 if(kind&&kind!=='all'&&(!['node','edge','trail'].includes(kind)||!/^[a-z0-9_-]+$/i.test(key)))return;
 route=mapAddress=shownMap=kind==='all'?'map/all':kind?'map/'+kind+'/'+key:'map';
 if(location.hash!=='#'+route)history.replaceState(null,'','#'+route);
};
window.openFromMap=address=>{
 if(mode!=='map'||!/^((timeline|read)\/\d+[a-z]|timeline)$/.test(address))return;
 mapFocus=mapFrame.contentDocument.activeElement;
 go(address);
};
