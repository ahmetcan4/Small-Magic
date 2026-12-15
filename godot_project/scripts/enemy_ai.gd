class_name EnemyAI
extends CharacterBody3D

## Enemy combat controller with elemental weakness, wetness conduction, burn DoT, and freeze stun.

@export var max_hp: float = 120.0
@export var weakness: StringName = &"lightning"
@export var resistance: StringName = &"earth"

var hp: float = 120.0
var ai_state: StringName = &"idle"
var wet_timer: float = 0.0
var burning_timer: float = 0.0
var frozen_timer: float = 0.0

func _ready() -> void:
	hp = max_hp

func apply_element_hit(raw_damage: float, element: StringName) -> float:
	if ai_state == &"dead":
		return 0.0
	var mult := 1.0
	if element == weakness:
		mult *= 1.5
	elif element == resistance:
		mult *= 0.65

	if element == &"water":
		wet_timer = 8.0
		burning_timer = 0.0
	elif element == &"fire":
		burning_timer = 4.0
		wet_timer = 0.0
	elif element == &"ice":
		frozen_timer = 3.0
	elif element == &"lightning" and wet_timer > 0.0:
		mult *= 1.45

	var final_dmg := roundf(raw_damage * mult)
	hp = maxf(0.0, hp - final_dmg)
	if hp <= 0.0:
		ai_state = &"dead"
	else:
		ai_state = &"chase"
	return final_dmg
