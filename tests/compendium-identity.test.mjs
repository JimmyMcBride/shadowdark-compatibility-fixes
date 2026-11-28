import test from 'node:test';
import assert from 'node:assert/strict';
import {collectSpells} from '../scripts/compendium-identity.mjs';
const spell=(id,classes,source='core')=>({_id:id,name:id,type:'Spell',system:{class:classes,source:{title:source}}});
const pack=(collection,docs)=>({collection,metadata:{type:'Item'},getIndex:async()=>docs});
const world=pack('world.spells-edited',[spell('a',['sorc','wiz']),spell('b',['sorc']),spell('c',['sorc'],'other')]);
const core=pack('shadowdark.spells',[spell('a',['wiz']),spell('b',['wiz']),spell('d',['wiz'])]);
test('class filtering precedes deduplication, independent of pack order',async()=>{for(const packs of [[world,core],[core,world]]) assert.equal((await collectSpells(packs,'sorc')).length,3)});
test('matching homebrew preferred; nonmatching homebrew does not hide core',async()=>{const r=await collectSpells([world,core],'wiz');assert.equal(r.length,3);assert.equal(r[0].pack,world.collection);assert.equal(r[1].pack,core.collection)});
test('preserve-all keeps distinct UUIDs',async()=>{const r=await collectSpells([world,core],'wiz',[],'preserve-all');assert.equal(r.length,4);assert.equal(new Set(r.map(x=>x.uuid)).size,4)});
test('source filtering preserved',async()=>assert.equal((await collectSpells([world,core],'sorc',['core'])).length,2));
test('does not mutate index entries',async()=>{await collectSpells([world],'sorc');assert.equal(world.getIndex instanceof Function,true);assert.equal((await world.getIndex())[0].uuid,undefined)});
test('reproduces 143 versus 12 regression',async()=>{const a=Array.from({length:143},(_,i)=>spell(String(i),['sorc']));const b=a.slice(0,131).map(x=>spell(x._id,['wiz']));assert.equal((await collectSpells([pack('world.spells-edited',a),pack('shadowdark.spells',b)],'sorc')).length,143)});

test('requests explicit indexed alignment and hydrates missing fields from winning pack',async()=>{
  const unrestricted=spell('a',['sorc']);
  const restricted=spell('b',['sorc']);
  const indexed=spell('c',['sorc']);
  indexed.system.alignment='neutral';
  const p=pack('world.spells-edited',[unrestricted,restricted,indexed]);
  p.getIndex=async ({fields})=>{assert.ok(fields.includes('system.alignment'));return [unrestricted,restricted,indexed]};
  const fetched=[];
  p.getDocument=async id=>{fetched.push(id);return {system:{alignment:id==='a'?'':'chaotic'}}};
  const result=await collectSpells([p],'sorc');
  assert.deepEqual(result.map(e=>e.doc.system.alignment),['','chaotic','neutral']);
  assert.deepEqual(fetched.sort(),['a','b']);
  assert.equal(unrestricted.system.alignment,undefined);
  // Mirror SpellBookSD's alignment predicate.
  assert.deepEqual(result.filter(e=>e.doc.system.alignment===''||e.doc.system.alignment==='lawful').map(e=>e.doc._id),['a']);
});
test('unresolved alignment is not silently treated as unrestricted',async()=>{
  const p=pack('world.spells-edited',[spell('a',['sorc'])]);
  p.getDocument=async()=>null;
  const [entry]=await collectSpells([p],'sorc');
  assert.equal(entry.doc.system.alignment,undefined);
});
