# Shadowdark Compatibility Fixes

Version 0.1.2 — experimental, targeting Foundry v14 and the diagnosed Shadowdark compendium API. The alignment hydration workaround has been confirmed in a live world; the packaged update still needs integration testing.

## Install
Use this manifest URL after the first release has been published:
https://github.com/JimmyMcBride/shadowdark-compatibility-fixes/releases/latest/download/module.json

In Foundry Setup, select Add-on Modules > Install Module, paste the manifest URL and install. Enable Shadowdark Compatibility Fixes in Manage Modules and reload all clients. Check the browser console for `spellbook patch installed`. Disable the module and reload to undo the runtime patch. No actor, spell, or compendium documents are changed by this module.

## Behavior
Spell alignment is hydrated from the exact selected document if missing from the system index. Overlapping parent and child index projections are avoided because Foundry v14 rejects them. Unresolved alignment is not treated as unrestricted.
Only class-specific `classSpellBook` calls are patched. Entries are filtered by class and source before deduplication. Default policy prefers matching copies in `world.spells-edited`, then other world packs, then other packs; ties retain the first encountered entry. Optional preserve-all policy keys by UUID and may expose duplicate names. Existing all-class calls and other compendium APIs remain unchanged. The module checks for the diagnosed upstream implementation and skips unexpected implementations. It uses a narrowly scoped runtime override, not libWrapper; compatibility with other wrappers is not verified. Disable after an upstream fix. Existing broken UUIDs must be repaired separately; the module does not perform migrations.

## Test in Foundry
1. Refresh to remove any temporary console patch, enable this module and reload.
2. Verify the homebrew spellbook count (143 in the original reproduction).
3. Open the level-up spellbook and verify the appropriate tier. Drag a spell into the level-up window without finalizing, then cancel.
4. Verify Wizard and Priest spellbooks, source filters, homebrew spell descriptions, and a non-GM client's spellbook. Test character generation and ordinary level-up separately. Check console for errors.

## Local tests
`node --test tests/*.test.mjs` (Node 20+).

## Publishing
Run the Release workflow manually from the default branch, or push a tag matching module.json (e.g. v0.1.2). The workflow runs tests and publishes a ZIP and manifest with GitHub release URLs. Update the version before subsequent releases.
