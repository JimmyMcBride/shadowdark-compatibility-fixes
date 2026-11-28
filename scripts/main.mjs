import {collectSpells} from './compendium-identity.mjs';
const ID = 'shadowdark-compatibility-fixes';
Hooks.once('init', () => {
  if (game.system.id !== 'shadowdark') return;
  game.settings.register(ID, 'enabled', {name:'Enable spellbook compatibility patch', scope:'world', config:true, type:Boolean, default:true, requiresReload:true});
  game.settings.register(ID, 'policy', {name:'Duplicate spell policy', scope:'world', config:true, type:String, choices:{'prefer-world':'Prefer matching homebrew copies','preserve-all':'Preserve every matching UUID'}, default:'prefer-world', requiresReload:true});
  game.settings.register(ID, 'preferredPack', {name:'Preferred spell compendium ID', scope:'world', config:true, type:String, default:'world.spells-edited', requiresReload:true});
});
Hooks.once('ready', () => {
  if (game.system.id !== 'shadowdark' || !game.settings.get(ID,'enabled')) return;
  const manager = typeof shadowdark !== "undefined" ? shadowdark.compendiums : undefined;
  const original = manager?.classSpellBook;
  // Fail closed if upstream no longer resembles the diagnosed implementation.
  if (typeof original !== 'function' || !original.toString().includes('_documents') || !manager._collectionFromArray?.toString().includes('d._id')) {
    console.warn(`${ID}: unexpected upstream implementation; patch skipped.`); return;
  }
  const patched = async function(casterClass, filterSources=true) {
    // Preserve the existing unfiltered/all-class API contract.
    if (!casterClass) return original.call(this,casterClass,filterSources);
    const sources = filterSources ? game.settings.get('shadowdark','sourceFilters') ?? [] : [];
    const policy = game.settings.get(ID,'policy');
    const entries = await collectSpells(game.packs,casterClass,sources,policy,game.settings.get(ID,'preferredPack'));
    const result = new (foundry.utils.Collection ?? globalThis.Collection)();
    for (const e of entries) result.set(policy === 'preserve-all' ? e.uuid : e.doc._id,e.doc);
    return result;
  };
  try { manager.classSpellBook = patched; if (manager.classSpellBook !== patched) throw Error('assignment rejected'); console.info(`${ID}: spellbook patch installed`); }
  catch (error) { console.error(`${ID}: patch could not be installed`,error); }
});
