# Ethereal Requiem — Architecture & Verification Report

## 1. Runtime & Platform Architecture
- **Live Playable Web Application (`src/`)**: Built with React 19, strict TypeScript, Three.js (`WebGL2`), `@dimforge/rapier3d-compat`, procedural Web Audio synthesizer, and bilingual (`EN` / `TR`) HUD and RPG menus.
- **Desktop Wrapper (`src-tauri/`)**: Configured via Tauri 2 for Windows 10/11 64-bit packaging with offline `localStorage` / file-system `.er-spell` support.
- **Godot 4.7.2 Source Project (`godot_project/`)**: Complete modular GDScript architecture (`project.godot`, `scenes/MainArena.tscn`, `material_physics_body.gd`, `elemental_simulation.gd`, `spell_node_graph.gd`, `er_spell_validator.gd`, `astra_controller.gd`, `enemy_ai.gd`, `proof_tests.gd`, and sample `.er-spell`) authored to match the TypeScript/Rapier3D gameplay systems.

## 2. Environment Tooling Reality Check
In this container environment, only `node` and `npm` are installed (`godot`, `godot4`, `cargo`, and `rustc` binaries are not present). Therefore:
- **Verified Directly in Container**: TypeScript compilation (`vite build` / `compile_applet`), ESLint (`lint_applet`), and the live Vitest suite (`npm test`) running against the real physics, material, spell-graph, evolution, `.er-spell`, enemy AI, and save modules.
- **Delivered as Source (Not Compiled Locally)**: `godot_project/` GDScript source files and `src-tauri/` desktop manifest. Opening `godot_project/project.godot` in Godot 4.7.2 on a Windows or Linux workstation allows immediate Windows `.exe` export, WebGL2 HTML5 export, and execution of `res://scripts/proof_tests.gd`.

## 3. Implemented Physics, Magic & UI Systems
1. **10 Physical Materials & Grab/Throw Sandbox**: `wood`, `stone`, `metal`, `glass`, `ice`, `water`, `sand`, `soil`, `cloth`, `crystal` with per-material density, friction, restitution, flammability, conductivity, shatterability, and meltability in `src/physics/materialSystem.ts` and Aetheria's Physics Sandbox (`G` grab/drop, `T` throw).
2. **9-Element Reactions**: `fire`, `water`, `ice`, `lightning`, `wind`, `earth`, `light`, `darkness`, `void` interact across materials, water pools, and enemies (burning spread, extinguishing, water freezing to low-friction ice, conductive lightning arcs, brittle shattering, earth walls).
3. **Visual Node Spell Programming & Branching Evolution Trees**:
   - Interactive draggable node editor (`src/ui/SpellNodeEditor.tsx`) with 13 node types, DFS cycle/output validation, live Three.js 3D preview (`src/ui/SpellPreview3D.tsx`), and data-only conditional runtime evaluation (`IF target is wet`, `IF hit wall`).
   - Branching Evolution Trees (`src/magic/spellEvolution.ts`) unlocked via Spell Research XP and Research Points in the Skills modal.
4. **Bilingual EN / TR Support & Performance Controls**: Complete English / Türkçe translations (`src/i18n/translations.ts`), dynamic `particleLimit`, and `physicsQuality` settings.

## 4. Verification Checklist (TEST 1 – TEST 11)
| Test | Scenario | Module Under Test |
| --- | --- | --- |
| TEST 1 | Wood ignites & burns down | `materialSystem.ts` |
| TEST 2 | Water extinguishes fire & wets target | `materialSystem.ts` |
| TEST 3 | Ice freezes conductive water to low-friction ice; fire melts back | `materialSystem.ts`, `terrain.ts` |
| TEST 4 | Lightning conducts & amplifies on metal/water/wet targets | `materialSystem.ts`, `terrain.ts` |
| TEST 5 | Physics grab, hold & throw impulse trajectory | `physicsWorld.ts` |
| TEST 6 | Brittle glass/crystal shatters under impact | `materialSystem.ts` |
| TEST 7 | Node graph cycle rejection, compile & conditional branch eval | `spellNodeGraph.ts` |
| TEST 8 | `.er-spell` import validation & script/proto/cap rejection | `customSpellSchema.ts` |
| TEST 9 | Enemy elemental weakness & wet lightning vulnerability | `enemyDatabase.ts` |
| TEST 10 | Branching Evolution Tree split/radius/impulse scaling | `spellEvolution.ts` |
| TEST 11 | Save/load roundtrip preserves XP, branches, custom spells & language | `saveSystem.ts` |
