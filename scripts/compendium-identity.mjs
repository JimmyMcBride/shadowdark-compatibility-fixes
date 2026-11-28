// Filter before deduplication; keep original index entries and their UUIDs.
export async function collectSpells(packs, casterClass, sources = [], policy = "prefer-world", preferredPack = "world.spells-edited") {
  const matches = [];
  for (const pack of packs) {
    if (pack.metadata.type !== "Item") continue;
    const index = await pack.getIndex({fields: ["system"]});
    for (const doc of index) {
      if (doc.type !== "Spell") continue;
      const source = doc.system?.source?.title ?? "";
      if (sources.length && source && !sources.includes(source)) continue;
      if (casterClass && !doc.system?.class?.includes(casterClass)) continue;
      const uuid = doc.uuid ?? `Compendium.${pack.collection}.Item.${doc._id}`;
      matches.push({doc: doc.uuid ? doc : {...doc, uuid}, uuid, pack: pack.collection, packRef: pack});
    }
  }
  const score = x => x.pack === preferredPack ? 2 : x.pack.startsWith("world.") ? 1 : 0;
  const selected = new Map();
  for (const entry of matches) {
    const key = policy === "preserve-all" ? entry.uuid : entry.doc._id;
    const prior = selected.get(key);
    if (!prior || score(entry) > score(prior)) selected.set(key, entry);
  }
  const entries = [...selected.values()];
  // Foundry v14 rejects overlapping parent and child index projections.
  // The system index can omit alignment, so hydrate missing values.
  // Hydrate from the exact winning pack, never assume unrestricted.
  await Promise.all(entries.map(async entry => {
    if (entry.doc.system.alignment != null) return;
    if (typeof entry.packRef.getDocument !== "function") return;
    const full = await entry.packRef.getDocument(entry.doc._id);
    if (full?.system?.alignment != null) {
      entry.doc = {...entry.doc, system: {...entry.doc.system, alignment: full.system.alignment}};
    }
  }));
  return entries.sort((a,b) => a.doc.name.localeCompare(b.doc.name) || a.uuid.localeCompare(b.uuid));
}
