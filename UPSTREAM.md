# Proposed upstream issue / PR

## Reproduction
Create a world copy of a system Spell retaining its document ID, add a custom class association only to the world copy, and request that class's spellbook. With the world pack traversed before the system pack, the system copy can replace the world copy in `_documents` before `classSpellBook` filters class membership. Observed in Foundry 14.370, Shadowdark schema 260731.1: 143 eligible edited spells, 131 IDs shared with core, 12 returned. A direct class-filtered world index workaround restored the spellbook.

## Proposed fix
Preserve full compendium identity during aggregation, or filter class eligibility before ID-based deduplication in the spellbook path. Audit every consumer of `_documents` and `_collectionFromArray` before changing their key contract. Agree with maintainers on whether matching world copies should override core copies or both should be visible. The compatibility module uses the former by default and provides the latter as an option. Do not change existing document IDs. Add tests for reverse pack order, duplicate IDs with different class membership, source filtering, duplicate matching copies, and drag/drop UUID identity. The local test suite provides a standalone reproduction, not a patch against the upstream repository. No upstream PR has been submitted.
