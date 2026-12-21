// Exercise every view without network access or browser dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const input = JSON.parse(fs.readFileSync('itinerary.json'));
const urls = new Set();
class Element {
  children = [];
  style = {};
  classList = {toggle(){}, add(){}};
  value = '';
  constructor(tag) { this.tag = tag; }
  get childElementCount() { return this.children.length; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; this.value = ''; }
  setAttribute() {}
  querySelector() { return this.children[0]; }
  getBoundingClientRect() { return {left:0}; }
  set href(value) {
    const u = new URL(value);
    if (u.hostname !== 'www.google.com') return;
    const p = u.searchParams;
    assert.equal(p.get('api'),'1');
    assert(p.get('query') || p.get('destination'));
    assert(!/[\p{Script=Han}｜@]|undefined|null/u.test(decodeURIComponent(u.search)));
    assert(!u.hash);
    for (const field of ['origin', 'destination', 'query']) {
      if (!p.has(field)) continue;
      assert(p.get(field).trim());
      const pin = input.pins[p.get(field)];
      if (pin) assert.equal(p.get(field + '_place_id'), pin);
    }
    if (p.has('destination')) assert(['walking','transit','driving'].includes(p.get('travelmode')));
    urls.add(value);
  }
}
const nodes = {};
const document = {
  getElementById: id => nodes[id] ??= new Element('div'),
  createElement: tag => new Element(tag)
};
const ctx = vm.createContext({document, location:{protocol:'file:'},console,URL,URLSearchParams,input,assert});
vm.runInContext(fs.readFileSync('app.js','utf8'),ctx);
vm.runInContext(`
(async () => {
  await loadItinerary({text:async()=>JSON.stringify(input)});
  assert.equal(days.length,14);
  const ids = days.flatMap(d=>d.activities.map(a=>a.id).filter(Boolean));
  assert.equal(new Set(ids).size,ids.length);
  assert(ids.includes('col'));
  assert.deepEqual(days.filter(d=>d.activities.some(a=>a.id==='pom')).map(d=>d.date),['2026-12-30']);
  for (const id of ['duomo','pisa']) assert(days[5].activities.some(a=>a.id===id));
  assert(days.every(d=>d.activities.every(a=>a.time && a.title && !a.restaurant)));
  assert(days[0].activities[1].steps.length===7);
  for (const s of Object.values(restaurants)) {
    if (s.pending) continue;
    for (const [id, walk] of Object.entries(s.near)) {
      assert(areas[id]?.map,id);
      assert(walk.minutes > 0 && walk.minutes <= 20 && walk.meters > 0);
    }
  }
  for (const c of countries) {
    $(c).onclick();
    for (const v of views) {
      $(v).onclick();
      if(v==='daily') for(const b of $('dates').children) b.onclick();
      if(v==='food' && c==='italy') {
        const [city,area,brand,limit]=$('panel').children[0].children.at(-1).children;
        area.value='forum'; limit.value='15'; limit.onchange();
        assert.equal($('panel').children[1].children[0].children.length,2);
        city.value='佛羅倫斯'; city.onchange();
        area.value='duomo'; brand.value='Osteria da Fortunata'; limit.value='5'; limit.onchange();
        assert.equal($('panel').children[1].children[0].tag,'details');
        brand.value='Pastasciutta'; brand.onchange();
        assert.equal($('panel').children[1].children[0].tag,'p');
      }
    }
  }
})()`,ctx).then(()=>{
  console.log('Unique Maps URLs',urls.size);
  if (process.argv.includes('--links')) for(const url of urls) console.log(url);
});
