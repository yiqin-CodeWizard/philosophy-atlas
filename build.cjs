// Package the original reader, chronology and influence map in one portable file.
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const json=o=>JSON.stringify(o).replaceAll('<','\\u003c');
function fill(template,values){
 return template.replace(/__([A-Z]+)__/g,(token,key)=>{
  if(!Object.hasOwn(values,key))throw new Error('Unresolved template slot '+token);
  return values[key]
 })
}
const data=require('./data/anthology.json');
const timeline=require('./data/chronology.json');
const graph=require('./data/graph.json');
const registry=JSON.parse(read('src/links.json')),ids=new Set(data.all.map(p=>p.id));
assert.equal(ids.size,196);
assert.equal(timeline.chapters.flatMap(c=>c.rows).length,125);
assert.deepEqual(new Set([...Object.values(registry.nodes).flat(),...registry.edges.flatMap(e=>e.via)]),ids);
assert.equal(graph.edges.length,registry.edges.length);
const checkId=id=>assert(ids.has(id),'Unknown voice '+id);
for(const id of Object.keys(graph.nodes))registry.nodes[id].forEach(checkId);
for(const [i,e] of graph.edges.entries()){
 assert.equal(i,e.id);
 assert(graph.nodes[e.a]&&graph.nodes[e.b]);
 for(const role of ['from','to','via'])registry.edges[i][role].forEach(checkId)
}
Object.values(registry.names).forEach(checkId);
const css=read('fonts/font.css')+'\n@font-face{font-family:Cormorant;src:url(data:font/woff2;base64,'+fs.readFileSync('fonts/cormorant-garamond-latin-500-normal.woff2').toString('base64')+') format("woff2");font-style:normal;font-weight:500;font-display:swap}\n/*'+read('fonts/OFL.txt')+'\n'+read('fonts/cormorant-garamond-LICENSE.txt')+'*/';
const assets=['socrates','plate','thinkers','voices'];
const art=Object.fromEntries(assets.map(file=>[file,'data:image/webp;base64,'+fs.readFileSync('vendor/'+file+'.webp').toString('base64')]));
const map=fill(read('src/map.html'),{
 FONT:css,CSS:read('src/map.css'),JS:read('src/map.js'),DATA:json(graph),LINKS:json(registry),
 PEOPLE:json(data.all.map(({id,name,topic,num,alias})=>({id,name,topic,num,alias})))
});
// One master for the masthead, colophon, browser tab and offline reader.
const mark=read('src/mark.svg');
const symbol=mark.replace(/^<svg [^ ]+ /,'<symbol id="chair" ').replace('</svg>','</symbol>');
const favicon=mark.replace('<path','<style>svg{color:#c83c1a}@media(prefers-color-scheme:dark){svg{color:#ff815e}}</style><path');
const content=fill(read('src/base.html'),{
 MARK:symbol,FAVICON:'data:image/svg+xml,'+encodeURIComponent(favicon),
 FONTS:css,STYLE:['reader','atlas','history'].map(k=>read('src/'+k+'.css')).join('\n'),
 DATA:json(data),CHRONOLOGY:json(timeline),GRAPH:json(graph),REGISTRY:json(registry),FRAME:json(map),
 GSAP:read('vendor/gsap.min.js'),
 APP:read('src/reader.js').replace('/*ART*/null',()=>json(art))
  .replace('/*EXPLORE*/',()=>read('src/atlas.js')+'\n'+read('src/history.js'))
});
fs.mkdirSync('public',{recursive:true});
fs.writeFileSync('public/mark.svg',mark);
fs.writeFileSync('public/favicon.svg',favicon);
fs.writeFileSync('public/index.html',content);
console.log('Built public/index.html ('+Math.round(content.length/1024)+' KiB) with '+ids.size+' voices, '+timeline.chapters.length+' periods and '+graph.edges.length+' map connections.');

