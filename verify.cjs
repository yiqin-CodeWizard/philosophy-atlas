const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const reader=JSON.parse(fs.readFileSync('public/index.html','utf8').match(/id="anthology">(.+?)<\/script>/s)[1]);
const graph=require("./data/graph.json");
const links=JSON.parse(fs.readFileSync('src/links.json','utf8'));
const ids=new Set(reader.all.map(a=>a.id)), mapped=new Set();
const aliases=Object.keys(links.names).sort((a,b)=>b.length-a.length).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
const re=new RegExp('(?<![\\p{L}\\p{M}])(?:'+aliases.join('|')+')(?![\\p{L}\\p{M}])','gu');
const matches=s=>Array.from(s.matchAll(re),m=>links.names[m[0]]);
assert.deepStrictEqual(Object.keys(links.nodes),Object.keys(graph.nodes));
assert.deepStrictEqual(Object.keys(links).sort(),['edges','names','nodes']);
assert.equal(ids.size,196);
assert.equal(links.edges.length,graph.edges.length);
assert.equal(Object.values(graph.nodes).filter(n=>!n.detail).length,56);
assert.equal(graph.edges.filter(e=>!e.detail).length,97);
const original=new Set(),expanded=new Set();
for(const {name,id} of reader.all){assert.equal(links.names[name],id);assert.deepStrictEqual(matches(name),[id])}
assert.ok(Object.values(links.names).every(id=>ids.has(id)));
let num=0,occurrences=0;
for(const row of Object.values(graph.nodes).concat(graph.edges)){
 const e=typeof row.id==='number';
 const rel=e?links.edges[row.id]:links.nodes[row.id];
 const listed=e?Object.values(rel).flat():rel;
 assert.equal(listed.length,new Set(listed).size,row.id);
 assert.ok(listed.every(id=>ids.has(id)));
 listed.forEach(id=>mapped.add(id));
 if(!row.detail)listed.forEach(id=>original.add(id));
 const named=matches(row.people);
 assert.ok(named.every(id=>listed.includes(id)),row.people);
 if(e){
  assert.ok(['b','m','c','p','d','j'].includes(row.kind));
  assert.ok(new URL(row.url).hostname);
  if(row.url2)assert.ok(new URL(row.url2).hostname);
  if(['p','d','j'].includes(row.kind))assert.doesNotMatch(row.people,/→/);
  if(row.detail)for(const id of [...rel.from,...rel.to])expanded.add(id);
  assert.ok(rel.from.every(id=>links.nodes[row.a].includes(id)));
  assert.ok(rel.to.every(id=>links.nodes[row.b].includes(id)));
  assert.deepStrictEqual(Object.keys(rel).sort(),['from','to','via']);
  assert.equal(row.id,num++);
  assert.ok(matches(row.desc).every(id=>listed.includes(id)||(row.id===30&&id==='16a')),row.desc);
 }
 occurrences+=matches(row.people).length+matches(row.desc).length;
}
assert.equal(num,graph.edges.length);
assert.deepEqual(mapped,ids);
assert.equal(original.size,117);
for(const id of ids)if(!original.has(id)){
 assert.ok(expanded.has(id),'Missing personal connection for '+id);
 assert.ok(Object.values(graph.nodes).some(n=>matches(n.people).includes(id)),'Missing map entry for '+id);
}
const connected=new Set(['soc']);
for(let size=0;size<connected.size;){
 size=connected.size;
 for(const {a,b} of graph.edges)if(connected.has(a)||connected.has(b))connected.add(a).add(b);
}
assert.equal(connected.size,Object.keys(graph.nodes).length,'Disconnected group on the full map');
assert.deepStrictEqual(matches('Zeno of Elea, Zeno of Citium, The Buddha’s teachings, al-Fārābī, Al-Fārābī, W. E. B. Du Bois, M. K. Gandhi, G. W. F. Hegel, Martin Luther King Jr.'),['8c','23a','9a','37b','37b','86a','89a','75a','89c']);
console.log({occurrences,people:mapped.size,extra:graph.edges.filter(e=>e.extra).length,internal:graph.edges.filter(e=>e.a===e.b).length,mentions:graph.edges.filter(e=>links.edges[e.id].via.length).map(e=>e.id)});
// Verify the exact source content after packing, including files served through srcdoc.
const read=(file,id)=>JSON.parse(fs.readFileSync(file,'utf8').split('id="'+id+'">')[1].split('</script>')[0]);
const history=require("./data/chronology.json");
const source=require("./data/anthology.json");
assert.deepStrictEqual(reader,source);
assert.deepStrictEqual(read('public/index.html','chronology'),history);
assert.deepStrictEqual(read('public/index.html','graph'),graph);
assert.deepStrictEqual(read('public/index.html','registry'),links);
const frame=read('public/index.html','mapSource');
const frameData=id=>JSON.parse(frame.split('id="'+id+'">')[1].split('</script>')[0]);
assert.deepStrictEqual(frameData('data'),graph);
assert.deepStrictEqual(frameData('links'),links);
assert.deepStrictEqual(frameData('people').map(p=>p.id),[...ids]);
const rows=history.chapters.flatMap(c=>c.rows);
assert.equal(rows.length,125);
assert.equal(history.chapters.length,13);
assert.equal(reader.all.filter(p=>!rows[parseInt(p.id,10)-1].people.includes(p.name)).length,17);
console.log('Verified all source records, map participants and answer IDs.');
