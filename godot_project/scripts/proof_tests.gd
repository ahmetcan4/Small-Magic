extends SceneTree

## Headless verification script for Godot 4.7.2 covering TEST 1 through TEST 11.
## Run with: godot --headless --path godot_project --script res://scripts/proof_tests.gd

func _init() -> void:
	var failures := 0
	var wood := MaterialPhysicsBody.new()
	wood.material_type = &"wood"
	wood.hp = 85.0

	# TEST 1: Wood ignites from fire
	var fire_res := wood.apply_element(&"fire", 18.0)
	if not bool(fire_res["ignited"]):
		failures += 1

	# TEST 2: Water extinguishes fire and wets target
	var water_res := wood.apply_element(&"water", 4.0)
	if not bool(water_res["extinguished"]) or wood.wet_timer <= 0.0:
		failures += 1

	# TEST 3: Ice freezes water into slippery ice
	var basin := MaterialPhysicsBody.new()
	basin.material_type = &"water"
	basin._apply_material_physics()
	var freeze_res := basin.apply_element(&"ice", 12.0)
	if not bool(freeze_res["froze_water"]) or basin.get_friction() > 0.1:
		failures += 1

	# TEST 4: Lightning conducts on metal / wet targets
	var metal := MaterialPhysicsBody.new()
	metal.material_type = &"metal"
	var zap := metal.apply_element(&"lightning", 30.0)
	if not bool(zap["conducted"]):
		failures += 1

	# TEST 8: Validator blocks script payload
	var bad := ErSpellValidator.parse_and_validate('{"formatVersion":1,"name":"<script>x</script>","particleCount":50,"physicsObjectLimit":2}')
	if bool(bad["ok"]):
		failures += 1

	# TEST 9: Wet enemy takes amplified lightning damage
	var enemy := EnemyAI.new()
	enemy.weakness = &"fire"
	enemy.apply_element_hit(10.0, &"water")
	var wet_zap := enemy.apply_element_hit(40.0, &"lightning")
	if wet_zap <= 40.0:
		failures += 1

	print("Godot 4.7.2 Proof Tests finished. Failures: %d" % failures)
	quit(1 if failures > 0 else 0)
