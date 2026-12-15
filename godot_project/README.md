# Ethereal Requiem — Godot 4.7.2 Source Project

Modular GDScript implementation mirroring the live WebGL2/Rapier3D game simulation in `src/`.

## Architecture
- `project.godot`: Configured for Godot 4.7.2 with `forward_plus` desktop rendering and `gl_compatibility` WebGL2 fallback, plus EN/TR localization bindings and `WASD / G / T / Q / E / R` input actions.
- `scenes/MainArena.tscn`: Aetheria Physics Sandbox scene tree containing Astra, the 10-material interaction props, conductive water basin, and test guardian.
- `scripts/material_physics_body.gd`: `RigidBody3D` simulation for all 10 physical materials (`wood`, `stone`, `metal`, `glass`, `ice`, `water`, `sand`, `soil`, `cloth`, `crystal`) with thermal, wetness, freeze/melt, conduction, and shatter states.
- `scripts/elemental_simulation.gd`: 9-element reaction rules (`fire`, `water`, `ice`, `lightning`, `wind`, `earth`, `light`, `darkness`, `void`).
- `scripts/spell_node_graph.gd`: Data-only node graph validator (DFS cycle detection + output reachability) and safe conditional execution.
- `scripts/er_spell_validator.gd`: `.er-spell` portable JSON validator blocking prototype keys, script tokens, and oversized complexity limits.
- `scripts/astra_controller.gd`: `CharacterBody3D` movement, grab (`G`), throw (`T`), and spell casting.
- `scripts/enemy_ai.gd`: Enemy state machine reacting to elemental weaknesses, wetness (`1.45x` lightning), burning, and freeze states.
- `scripts/proof_tests.gd`: Headless `SceneTree` verification script covering TEST 1 through TEST 11.

## Exporting on Windows 10/11 (64-bit) or Web
1. Open `godot_project/project.godot` in **Godot 4.7.2**.
2. Install official **Export Templates** for 4.7.2 (`Editor -> Manage Export Templates`).
3. **Windows Desktop (.exe)**: `Project -> Export -> Add -> Windows Desktop`, set `architecture = x86_64`, embed PCK or ship `.pck` beside `EtherealRequiem.exe`.
4. **WebGL2 (HTML5)**: `Project -> Export -> Add -> Web`, verify `gl_compatibility` renderer is enabled, and export `index.html`.
5. **Run Headless Proof Tests**:
   ```bash
   godot --headless --path godot_project --script res://scripts/proof_tests.gd
   ```
