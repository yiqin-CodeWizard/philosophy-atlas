// Historical dates and arguments come from the chronology. Anthology IDs retain the
// original entry number even when the editor placed a later voice in another period.
const HistoryView=(()=>{
 const periods=['Wisdom and nature','Virtue and education','Pleasure and doubt','Minds and translations','Reason and faith','Renaissance and reform','Knowledge and authority','The Enlightenment','The industrial world','Experience and language','Rules and institutions','Debates over justice','Current debates'];
 const themes=[
  ['E','How should we live?','Ethics','Compare Aristotle on character, Kant on duty and Mill on consequences.'],
  ['K','What can we know?','Knowledge','Compare Nyāya on testimony, Hume on habit and Fricker on credibility.'],
  ['R','What is real?','Reality','Read Parmenides on being, Nāgārjuna on emptiness and Spinoza on unity.'],
  ['S','What is the self?','Mind and self','Follow the Upaniṣads, the Buddha and the modern debate about consciousness.'],
  ['J','What makes a society just?','Justice and power','Compare Confucius on example, Hobbes on order and Rawls on fairness.'],
  ['G','How do reason and faith meet?','Reason and faith','Compare Augustine on the will, Maimonides on language and Aquinas on natural law.']
 ];
 const more=[
  ['Christopher W. Gowans on self-cultivation','https://academic.oup.com/book/39192'],
  ['Katja Krause and coeditors on premodern philosophy','https://www.routledge.com/Contextualizing-Premodern-Philosophy-Explorations-of-the-Greek-Hebrew/Krause-Lpez-Farjeat-Oschman/p/book/9781032314686'],
  ['Anke Graneß on writing the history of philosophy in Africa','https://www.tandfonline.com/doi/full/10.1080/13696815.2015.1053799'],
  ['Eileen O’Neill on early modern women philosophers','https://cla.csulb.edu/departments/philosophy/wp-content/uploads/2018/01/ONeill-2005-Early-modern-women.pdf']
 ].map(([title,url])=>({title,url}));
 const pad=n=>String(n).padStart(2,'0');
 const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ø/g,'o').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const synonyms={
  daoism:'taoism',jain:'jainism',buddh:'buddhism','south asia':'india indian',vedanta:'hindu hinduism',upanisads:'hindu hinduism',gita:'hindu hinduism',nyaya:'hindu hinduism',samkhya:'hindu hinduism',neoplatonism:'neo platonism',plato:'republic',india:'indian',islamic:'muslim islam arabic',babylonia:'mesopotamia iraq',stoicism:'stoics stoic philosophy',america:'american',africana:'african','anti caste':'mohandas gandhi bhimrao',ghana:'africa african',ethiopia:'african africa',egypt:'african africa',iran:'persia persian',roman:'rome',algeria:'africa african',mediterranean:'greek',greek:'greece',democritus:'presocratic',parmenides:'presocratic',milesian:'greek greece presocratic',athens:'greek greece','southern italy':'greek greece presocratic','northern italy':'renaissance',korea:'korean',china:'chinese',britain:'british uk','united states':'usa american us',german:'germany',vienna:'austria',france:'french',mexico:'america indigenous aztec','new spain':'mexico america','central america':'indigenous',causality:'cause causation',kant:'kritik critique',enlightenment:'illuminism',socrates:'socratic',rawls:'veil of ignorance','ai ethics':'artificial intelligence',sentience:'artificial intelligence animal',power:'politics political',christian:'christianity',augustine:'st augustine',aquinas:'saint st thomas christianity',maimonides:'judaism',wittgenstein:'tractatus','al kindi':'islamic',avicenna:'islamic','post structuralism':'poststructuralism',feminist:'feminism','du bois':'dubois'
 };
 // The 17 companion readings have no independent date in the timeline. Give them
 // question tags from their own topics and place them in the reader's order.
 const companions={'8c':'RK','14b':'E','17c':'EJ','26b':'RE','29b':'E','30b':'ES','35b':'SG','42b':'EK','44b':'SG','54b':'EG','54c':'KG','57b':'G','61b':'KE','82b':'E','89c':'JE','100b':'J','112c':'JK'};
 function collect(){
  const authors=[],after=[];
  let last=0;
  for(const p of people){
   if(companions[p.id]) (after[last]??=[]).push({id:p.id,voices:[p],school:p.topic,themes:companions[p.id],idea:p.anchor,links:p.refs});
   else{last=parseInt(p.id,10);(authors[last]??=[]).push(p)}
  }
  // Kant has three historical entries and a single voice.
  authors[71]=authors[73]=authors[70];
  let n=0;
  return chronology.chapters.map((c,i)=>{
   const rows=c.rows.flatMap(r=>{
    n++;
    return [{...r,id:String(n),voices:authors[n]},...(after[n]||[])]
   });
   for(const r of rows){
    const head=norm([r.place,r.people,r.school,...r.voices.map(p=>p.name)].join(' '));
    const extra=Object.entries(synonyms).filter(([key])=>head.includes(key)).map(([,value])=>value);
    const tags=themes.filter(([k])=>r.themes.includes(k)).map(t=>t[2]);
    r.index=' '+norm([head,r.date,r.idea,...extra,...tags,...r.voices.map(p=>p.alias)].join(' '))+' ';
   }
   return {...c,i,rows}
  })
 }
 const chapters=collect(), all=chapters.flatMap(c=>c.rows), shortCount=all.filter(r=>r.key).length;
 const sessions=new Map();
 function sources(links){
  return links.map(l=>`<a href="${html(l.url)}" target="_blank" rel="noopener noreferrer">${html(l.title)} ${icon('external')}</a>`).join('')
 }
 function names(r){
  // Keep qualifications such as "literary speaker" and "attributed author".
  const text=r.people||r.voices[0].name;
  const last=r.voices.at(-1).name;
  const qualifier=text.slice(text.lastIndexOf(last)+last.length).replace(/^, /,'');
  const result=r.voices.map(p=>{
   const name=html(p.name);
   const map=hasLinks(p.id)?`<a class="hist-map" href="#map/person/${p.id}" aria-label="Explore influences for ${name}" title="Explore influences for ${name}">${icon('map')}</a>`:'';
   return `<span class="hist-person"><a class="hist-name" data-timeline-id="${p.id}" href="#read/${p.id}" title="Read imagined replies for ${name}">${name}</a>${map}</span>`
  }).join(' ');
  return result+(qualifier?` <span class="hist-qualifier">${html(qualifier)}</span>`:'')
 }
 function entry(r){
  return `<article class="hist-row${r.key?' hist-key':''}" data-hist-row="${r.id}">
   <div class="hist-when">${r.date?`${html(r.date)}<span>${html(r.place)}</span>`:'Companion reading'}</div>
   <div class="hist-what">
    <div class="hist-school">${html(r.school)}</div>
    <h3 aria-label="${html(r.people||r.voices[0].name)}">${names(r)}</h3>
    <button class="hist-expand" data-hist-expand="${r.id}" aria-controls="hist-body-${r.id}" aria-label="Details for ${html(r.people||r.voices[0].name)}" aria-expanded="false"><span class="fold-plus" aria-hidden="true"></span></button>
    <div class="hist-body" id="hist-body-${r.id}">
     <p class="prose">${html(r.idea)}</p>
     <div class="hist-refs">${sources(r.links)}</div>
    </div>
   </div>
  </article>`
 }
 function section(c){
  return `<section class="hist-section" aria-labelledby="hist-title-${c.i}">
   <div class="hist-dates">${pad(c.i+1)} <i></i> ${html(c.dates)}</div>
   <h2 id="hist-title-${c.i}" tabindex="-1">${html(c.title)}</h2>
   <p class="hist-lead">${html(c.lead)}</p>
   ${c.rows.map(entry).join('')}
  </section>`
 }
 function guide(){
  return `<div class="hist-guide" id="hist-guide" hidden>
   <div><h2>Reading the timeline</h2><p>${html(chronology.note)}</p>
   <p>The ${people.length} voices include dialogue figures and authors of uncertain identity. The ${Object.keys(companions).length} companion readings sit alongside related entries without a date of their own.</p>
   <p>The diamond marks ${shortCount} turning points. In the compact index, use the plus sign to open an argument and its sources. Sources open online.</p>
   <h3>Further reading</h3><div class="hist-refs">${sources(more)}</div></div>
   <div><h2>Follow a question</h2><p>Following a theme connects ideas across periods. For evidence of influence, open the map beside a name.</p>
   ${themes.map(([k,q,,example])=>`<button data-hist-ask="${k}">${q}<span>${example}</span></button>`).join('')}</div>
  </div>`
 }
 function tools(){
  return `<div class="hist-tools" role="search" aria-label="Find timeline entries">
   <label class="hist-search">${icon('search')}<input type="search" aria-label="Search by name, school or place" autocomplete="off" placeholder="Search timeline"></label>
   <label class="hist-jump"><span aria-hidden="true"></span><select aria-label="Jump to a period">
    ${chapters.map(c=>`<option value="${c.i}">${html(c.dates)} · ${html(c.title)}</option>`).join('')}
   </select>${icon('down')}</label>
   <label class="hist-theme"><select aria-label="Filter by question"><option value="">All questions</option>
    ${themes.map(([k,q])=>`<option value="${k}">${q}</option>`).join('')}
   </select>${icon('down')}</label>
   <button class="hist-short" aria-pressed="false" title="Short route · ${shortCount} turning points"><i></i>Short route</button>
   <button class="hist-density" aria-label="Compact index" title="Compact index" aria-pressed="false">${icon('list')}<span>Compact</span></button>
   <div class="hist-status"><span role="status"></span><button class="hist-clear" hidden>Clear<span> filters</span></button></div>
  </div>`
 }
 function page(){
  return `<article class="deck hist">
   <div class="chapter-head hist-top"><div>
    <h1>${html(chronology.title)}</h1>
    <p>Choose a name to read an imagined reply, or ${icon('map')} to explore influences.</p>
    <button class="link" aria-controls="hist-guide" aria-expanded="false" data-hist-guide>${icon('info')} Reading guide</button>
   </div>${engraving(named.get('8c'))}</div>
   ${guide()}${tools()}
   <div class="hist-layout">
    <nav class="hist-periods" aria-label="Timeline periods">
     ${chapters.map(c=>`<button data-hist-period="${c.i}" title="${html(c.dates)} · ${html(c.title)}"><span>${pad(c.i+1)}</span>${periods[c.i]}</button>`).join('')}
    </nav>
    <div class="hist-feed">
     <div class="hist-empty" hidden><h2>No matching entries</h2><p>Try a surname or a broader question.</p><button class="link action hist-clear">Show all entries ${icon('next')}</button></div>
     ${chapters.map(section).join('')}
    </div>
   </div>
   <div class="bottom"><button class="link" data-top>Back to top</button><button class="link" data-hist-print>Print timeline</button><a class="link action" href="#map">Explore influences ${icon('next')}</a></div>
  </article>`
 }
 // Track the period at the reading edge. The shared router replaces #main on exit.
 function marker(){
  const bar=$('.hist-tools',$main);
  if(!bar)return;
  const index=$('.hist-periods',$main),jump=$('.hist-jump select',$main);
  const edge=Math.max($('#top').offsetHeight,bar.getBoundingClientRect().bottom)+52;
  const atEnd=window.scrollY>0&&window.scrollY+innerHeight>=document.documentElement.scrollHeight-2;
  let current=-1;
  for(const [i,sec] of $$('.hist-section',$main).entries()){
   if(sec.hidden)continue;
   if(atEnd||current<0||sec.getBoundingClientRect().top<=edge)current=i;
  }
  if(index.dataset.active===String(current))return;
  index.dataset.active=current;
  jump.selectedIndex=current;
  $('.hist-jump span',bar).textContent=current<0?'Period':chapters[current].dates.replace('c. ','');
  const old=$('[aria-current]',index),btn=index.children[current];
  old?.removeAttribute('aria-current');
  if(!btn)return;
  btn.setAttribute('aria-current','location');
  if(btn.offsetTop<index.scrollTop)index.scrollTop=btn.offsetTop;
  else if(btn.offsetTop+btn.offsetHeight>index.scrollTop+index.clientHeight)index.scrollTop=btn.offsetTop+btn.offsetHeight-index.clientHeight;
 }
 window.addEventListener('scroll',marker,{passive:true});
 window.addEventListener('resize',marker);
 function mount(voiceId='',options={}){
  if(!named.has(voiceId))voiceId='';
  const state=options.restore&&sessions.get(voiceId)||{term:'',theme:'',short:false,compact:false,expanded:new Set(),guide:false};
  sessions.set(voiceId,state);
  $main.innerHTML=page();
  const root=$('.hist',$main),bar=$('.hist-tools',root),sections=$$('.hist-section',root);
  const search=$('.hist-search input',bar),theme=$('.hist-theme select',bar),jump=$('.hist-jump select',bar);
  const short=$('.hist-short',bar),density=$('.hist-density',bar),guideBtn=$('[data-hist-guide]',root);
  const items=$$('.hist-row',root),nav=$$('.hist-periods button',root);
  const head=()=>$('#top').offsetHeight;
  const cap=()=>head()+(getComputedStyle(bar).position==='sticky'?bar.offsetHeight:0);
  const to=(node,margin=0)=>{
   const y=window.scrollY+node.getBoundingClientRect().top-cap()-margin;
   window.scrollTo({top:y,behavior:'instant'});
   marker()
  };
  const openGuide=on=>{
   state.guide=on;
   guideBtn.setAttribute('aria-expanded',on);
   $('.hist-guide',root).hidden=!on
  };
  const filter=(move=true)=>{
   const words=norm(state.term).split(' ').filter(Boolean);
   const counts=Array(chapters.length).fill(0);
   let n=0,i=0;
   for(const c of chapters)for(const r of c.rows){
    const show=(!state.short||r.key)&&r.themes.includes(state.theme)&&words.every(w=>r.index.includes(w.length===2?' '+w+' ':w));
    items[i++].hidden=!show;
    if(show){counts[c.i]++;n++}
   }
   counts.forEach((count,i)=>{
    sections[i].hidden=!count;
    nav[i].disabled=!count;
    jump.options[i].disabled=!count
   });
   short.setAttribute('aria-pressed',state.short);
   $('span[role=status]',bar).textContent=(n===all.length?n:n+' of '+all.length)+' entries';
   $('.hist-clear',bar).hidden=!(state.term||state.theme||state.short);
   $('.hist-empty',root).hidden=!!n;
   jump.disabled=!n;
   if(move&&bar.getBoundingClientRect().top<=head()+1)to($('.hist-layout',root));
   marker()
  };
  const clear=(question='')=>{
   state.term=search.value='';
   state.theme=theme.value=question;
   state.short=false;
   filter()
  };
  const compact=()=>{
   root.classList.toggle('hist-compact',state.compact);
   density.setAttribute('aria-pressed',state.compact);
   items.forEach(row=>{
    const expanded=state.expanded.has(row.dataset.histRow);
    $('.hist-expand',row).setAttribute('aria-expanded',expanded);
    $('.hist-body',row).hidden=state.compact&&!expanded
   });
   marker()
  };
  const goPeriod=i=>{
   const target=sections[i];
   if(!target||target.hidden)return;
   $('h2',target).focus({preventScroll:true});
   to(target)
  };
  search.value=state.term;
  theme.value=state.theme;
  openGuide(state.guide);
  compact();
  filter(false);
  search.oninput=()=>{state.term=search.value;filter()};
  theme.onchange=()=>{state.theme=theme.value;filter()};
  jump.onchange=()=>goPeriod(+jump.value);
  root.onclick=e=>{
   const btn=e.target.closest('button,a');
   if(!btn)return;
   const d=btn.dataset;
   if(d.histPeriod!=null)goPeriod(+d.histPeriod);
   else if(d.histGuide!=null)openGuide(!state.guide);
   else if(d.histPrint!=null)window.print();
   else if(d.histAsk){
    openGuide(false);
    clear(d.histAsk);
    theme.focus({preventScroll:true});
    to($('.hist-layout',root))
   }else if(btn===short){
    state.short=!state.short;
    filter()
   }else if(btn===density){
    // Keep the same entry in view when changing the index density.
    const edge=cap(),anchor=items.find(row=>!row.hidden&&row.getBoundingClientRect().bottom>edge+5);
    const pos=anchor?.getBoundingClientRect().top;
    state.compact=!state.compact;
    state.expanded.clear();
    compact();
    if(anchor&&pos<edge+120)to(anchor,Math.max(0,pos-edge))
   }else if(d.histExpand){
    if(state.expanded.has(d.histExpand))state.expanded.delete(d.histExpand);
    else state.expanded.add(d.histExpand);
    compact()
   }else if(btn.classList.contains('hist-clear')){
    clear();
    search.focus({preventScroll:true})
   }else if(btn.matches('.hist-name,.hist-map')){
    state.target={row:btn.closest('.hist-row').dataset.histRow,href:btn.getAttribute('href')}
   }
  };
  const returning=options.restore&&Number.isFinite(options.scrollY);
  const anchor=returning&&state.target;
  const target=anchor?$(`[data-hist-row="${anchor.row}"] a[href="${anchor.href}"]`,root):voiceId&&$(`[data-timeline-id="${voiceId}"]`,root);
  if(target&&!target.closest('.hist-row').hidden)target.classList.add('hist-chosen');
  // The router focuses #main first. Apply an exact return position or reveal a
  // direct link after layout, and account for late-loading fonts on first open.
  requestAnimationFrame(()=>{
   if(!root.isConnected)return;
   const place=()=>{
    if(returning)window.scrollTo({top:options.scrollY,behavior:'instant'});
    else if(target)to(target.closest('.hist-row'),Math.min(86,window.innerHeight*.12));
    marker()
   };
   if(target&&(!returning||anchor))target.focus({preventScroll:true});
   place();
   const pos=window.scrollY;
   document.fonts.ready.then(()=>{
    if(root.isConnected&&Math.abs(window.scrollY-pos)<2)place()
   })
  })
 }
 return {mount}
})();
