# Ethereal Requiem — Development Documentation

**Version:** 1.0.0  
**Identity:** Ethereal Requiem — Anime Magic Sandbox RPG

## Architecture Overview

- `src/core/`: Shared TypeScript domain types (`types.ts`), balance/palette constants (`constants.ts`), and WebGL2/WebGPU-ready renderer pipeline (`renderer.ts`) with software-WebGL detection, `RoomEnvironment` IBL, and `UnrealBloomPass`.
- `src/shaders/` & `src/assets/`: Custom GLSL shaders (cel-shading gradient `DataTexture`, rotating arcane magic circles, day/night sky dome, Fresnel aura barriers) and procedural `CanvasTexture` generators.
- `src/world/` & `src/regions/`: Deterministic multi-biome terrain heightmap (`groundHeightAt`) spanning 5 interconnected regions (Aetheria, Eldoria, Frostveil, Ignareth, Voidlands), instanced flora/crystals, fast-travel shrines, 10 collectible Starlight Shards, and 4 Hidden Discovery Pedestals unlocking evolved signature spells.
- `src/physics/` & `src/destruction/`: `@dimforge/rapier3d-compat` physics simulation with heightfield ground, radial explosion/black-hole forces, tornado vortex physics, anti-gravity domain suspension (`applyAntiGravityZone`), explosive barrels, breakable pillars/walls, and pooled debris (`MAX_DEBRIS = 60`).
- `src/player/` & `src/camera/`: 14-part composite anime protagonist **Astra** (`astraModel.ts`) with Soul Ascension luminous wings and Infinite Barrier geodesic dome, third-person movement/combo/dodge controller (`playerController.ts`), and exponential-damped camera (`thirdPersonCamera.ts`).
- `src/magic/`: 20 elemental spells + 10 original anime-inspired signature spells (`animeSpells.ts`) + 4 functional spell combinations + conductive water interactions + validated data-only `.er-spell` custom spell schema (`customSpellSchema.ts`, `customSpellStore.ts`).
- `src/enemies/` & `src/bosses/`: 8 enemy archetypes with patrol/chase/attack/dodge AI and elemental resistances + 3 multi-phase bosses (`Seraphina`, `Ignis`, `Malakor`).
- `src/progression/`, `src/inventory/`, `src/quests/`, `src/save/`: Level 1–100 progression, functional equipment +1..+10 upgrades, crafting recipes, main/side/collectible/hidden quests, 3 interactive NPCs, and versioned multi-slot IndexedDB + Tauri filesystem saves.
- `src/audio/`: 100% procedural Web Audio API soundtrack and SFX synthesizer.
- `desktop/src-tauri/`: Complete Tauri 2 Rust backend and Windows x64 installer configuration.

## Known Limitations

1. **Windows Desktop Binary Compilation:** The automated build sandbox runs on Linux without Rust/Cargo or Windows MSVC/MinGW toolchains (`cargo`, `rustc`, `x86_64-w64-mingw32-gcc` are not present in this environment). Therefore, the `desktop/src-tauri` project and Rust filesystem commands are implemented and ready, while the `.exe`/`.msi` binary itself has not been compiled inside this Linux container and must be built on a Windows 10/11 machine following `docs/KURULUM_TR.md`.
2. **WebGPU Mode:** Renderer uses WebGL2 as the universal baseline with `navigator.gpu` capability detection reported in the UI; full Three.js `WebGPURenderer` TSL node-material dual-pipeline is left on WebGL2 for maximum cross-browser stability (Chrome/Edge/Firefox).
3. **Procedural 3D Assets:** Characters, monsters, bosses, and architecture are built using multi-part procedural Three.js `Group` rigs and cel-shaded/PBR materials rather than external `.glb` files, guaranteeing zero 404 asset failures offline.
