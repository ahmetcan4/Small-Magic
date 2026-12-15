class_name AstraController
extends CharacterBody3D

## Astra playable controller: WASD locomotion, Grab (G), Hold, Throw (T), and spell casting.

@export var move_speed: float = 8.5
@export var throw_impulse: float = 22.0

var held_body: MaterialPhysicsBody = null
var yaw: float = 0.0
var mana: float = 120.0

func _physics_process(delta: float) -> void:
	var dir := Vector3.ZERO
	if Input.is_action_pressed("move_forward"):
		dir.z -= 1.0
	if Input.is_action_pressed("move_backward"):
		dir.z += 1.0
	if Input.is_action_pressed("move_left"):
		dir.x -= 1.0
	if Input.is_action_pressed("move_right"):
		dir.x += 1.0

	if dir.length_squared() > 0.001:
		dir = dir.normalized()
		yaw = atan2(dir.x, dir.z)
	velocity.x = dir.x * move_speed
	velocity.z = dir.z * move_speed
	if not is_on_floor():
		velocity.y -= 24.0 * delta
	move_and_slide()

	if held_body != null and not held_body.broken:
		var fwd := Vector3(sin(yaw), 0.0, cos(yaw))
		var target_pos := global_position + Vector3(0.0, 1.5, 0.0) + fwd * 2.3
		held_body.global_position = target_pos
		held_body.linear_velocity = Vector3.ZERO

func grab_nearest(candidates: Array[MaterialPhysicsBody]) -> MaterialPhysicsBody:
	if held_body != null:
		return held_body
	var best: MaterialPhysicsBody = null
	var best_dist := 4.6
	for b in candidates:
		if b == null or b.broken or b.freeze:
			continue
		var d := b.global_position.distance_to(global_position)
		if d < best_dist:
			best_dist = d
			best = b
	held_body = best
	return held_body

func throw_held(aim_dir: Vector3) -> bool:
	if held_body == null:
		return false
	var target := held_body
	held_body = null
	var dir := (aim_dir + Vector3(0.0, 0.25, 0.0)).normalized()
	target.apply_central_impulse(dir * throw_impulse * maxf(1.0, target.mass * 0.25))
	return true
