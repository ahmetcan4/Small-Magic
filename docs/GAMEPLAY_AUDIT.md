# Gameplay Audit

Method: code reading and call-path tracing from input to effect (not running the game). Ratings: **A** playable end-to-end, **B** partial, **C** visual-only, **D** type/doc/unused only. Baseline commit: `28ccd2a`.

## Magic and elements
| Item | Rating | Notes |
|---|---|---|
| Fire / Water / Ice / Lightning / Wind | A | Burning, wetness, freezing, conduction, wind impulses all have world effects (`materialSystem.ts`, `destructionSystem.ts`, `enemyManager.ts`). |
| Earth | A/B | Earth wall is a Rapier body; quake force works. |
| Light | B | Heal/shield work. No reveal-hidden-objects mechanic; no bonus vs dark enemies in code. |
| Darkness | B | Lifesteal orb, domain. No concealment/stealth. |
| Void | A/B | Black hole pull + detonation, time slow. |
| Arcane | D | Not in `ElementType`. |
| Element combos | B | 3 of 8 change field state; 5 only add a banner/bonus damage. |
| Enemy statuses lifted/gravity_pulled/molten/shielded | C | Set but not handled in `damageEnemy`. |

## Spell editor
- Node kinds present: element_source, shape, behavior, trigger, condition, timer, physics_force, elemental_reaction, area_effect, explosion, vfx, sfx, spell_output. Several requested kinds (Target, Damage, Status, Modifier, Split, Repeat) are not separate nodes.
- Graph is compiled on edit (A/B) but only *executed at runtime* for projectile impacts (B). Delay, trigger, sfx, homing, piercing, bouncing, splitting have no runtime effect.
- Create/rename/duplicate/delete/save/export/import/test-cast work (A). Preview is a rotating mesh, not the real spell (C).
- Only 3 inspector forms exist (B).

## .er-spell import
Size limit, forbidden keys, depth cap, script-string regex, version check, whitelists all present (A/B). **Gaps:** node-graph contents not validated on import (no cycle/kind/edge check, params unclamped); imported explosion damage can bypass the 260 cap; localStorage library is trusted unvalidated.

## Anime abilities
10 signature spells exist with cost/cooldown/levels (A); evolution trees cover only 8 spells, 2 of the 10 anime spells (B). **Missing:** crimson slash, shadow transformation, spirit blade, lightning dash, teleport, time acceleration, shadow summons (D). Spatial compression is approximated by Astral Singularity.

## Physics and destruction
- Colliders: heightfield + **cuboid only** (B). No sphere/cylinder/capsule/convex hull.
- Grab teleports the body with `setTranslation` every frame (B-); no rotation control.
- Debris is pooled meshes with hand-written gravity, not Rapier bodies (C). Cap exists (90).
- Player/enemies/bosses have no colliders; no contact events, so thrown props deal no damage.
- `physicsQuality`, `fpsLimit`, shadow quality tiers unused (D).
- Explosion / vortex / black-hole / anti-gravity forces are real impulses on props (A).

## Player
Movement, jump/double jump, sprint, dodge, 3-hit combo, heavy attack (A/B). No key rebinding (D); `B` unbound; Shift overloaded.

## Enemies and bosses
- 8 archetypes share one AI (B-). No training dummy; "ranged" enemies deal instant damage with no projectile; flying is cosmetic; no pathfinding/LOS; no armor mechanic.
- 3 bosses, 2 phases each, one shared ring-AoE attack (B-). No projectiles/adds/leash/reset.

## World
5 regions (Aetheria, Eldoria, Frostveil, Ignareth, Voidlands). **Umbravale and Voidreach do not exist.** Only Ignareth has a hazard; no bosses in Aetheria/Eldoria (B).

## RPG
Level/XP/derived stats/attributes (A). **No skill tree** (spell levels only). Equipment 3 slots, no comparison UI, no unequip. Rarity lacks **Uncommon and Ancient**. 18 items; loot is a flat table (B).

## Quests
6 quests; no exploration/training/spell-discovery quest types; `talk` has no emitter; journal shows no rewards (B).

## Save
4 slots, autosave 45 s, Tauri + IndexedDB + localStorage (A). No migration; corrupt saves silently show as empty and are overwritten (B-). No in-game load.

## UI
Missing screens: **Codex**, **skill tree**. Settings unreachable from pause; Esc in Settings starts gameplay; Gareth's "open forge" button only closes the dialog.

## Audio
All procedural Web Audio. Music (B), spell SFX (A-), combat (B), UI (B). No ambient, enemy or boss SFX. No ambient volume slider. i18n only 27 keys.

## Performance
Render scale + bloom + on/off shadows work. No LOD, no physics body cap, no benchmark overlay (FPS number only).

## Priority order for implementation
1. Arcane element + import-graph hardening (security) 
2. Collider shapes + spring-based grab + body cap
3. Missing anime abilities, Light/Darkness mechanics
4. Enemy ranged projectiles + training dummy; boss move sets
5. Umbravale / Voidreach; rarity tiers; skill tree; codex
6. Rebinding, settings fixes, benchmark overlay, code splitting
