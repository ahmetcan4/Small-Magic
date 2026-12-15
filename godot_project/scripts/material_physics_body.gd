class_name MaterialPhysicsBody
extends RigidBody3D

## Physical simulation body supporting all 10 Ethereal Requiem materials:
## wood, stone, metal, glass, ice, water, sand, soil, cloth, crystal.

@export var material_type: StringName = &"wood"
@export var max_hp: float = 100.0

var hp: float = 100.0
var broken: bool = false
var temperature: float = 20.0
var burning_timer: float = 0.0
var wet_timer: float = 0.0
var frozen_timer: float = 0.0
var electrified_timer: float = 0.0

const MATERIAL_PROPS := {
	&"wood": {"density": 0.65, "friction": 0.65, "restitution": 0.25, "flammable": true, "conductive": false, "shatterable": true, "meltable": false},
	&"stone": {"density": 2.40, "friction": 0.80, "restitution": 0.15, "flammable": false, "conductive": false, "shatterable": true, "meltable": false},
	&"metal": {"density": 7.80, "friction": 0.45, "restitution": 0.35, "flammable": false, "conductive": true, "shatterable": false, "meltable": false},
	&"glass": {"density": 2.50, "friction": 0.22, "restitution": 0.30, "flammable": false, "conductive": false, "shatterable": true, "meltable": false},
	&"ice": {"density": 0.92, "friction": 0.04, "restitution": 0.20, "flammable": false, "conductive": false, "shatterable": true, "meltable": true},
	&"water": {"density": 1.00, "friction": 0.25, "restitution": 0.05, "flammable": false, "conductive": true, "shatterable": false, "meltable": false},
	&"sand": {"density": 1.60, "friction": 0.72, "restitution": 0.08, "flammable": false, "conductive": false, "shatterable": true, "meltable": false},
	&"soil": {"density": 1.40, "friction": 0.78, "restitution": 0.05, "flammable": false, "conductive": false, "shatterable": true, "meltable": false},
	&"cloth": {"density": 0.35, "friction": 0.85, "restitution": 0.10, "flammable": true, "conductive": false, "shatterable": true, "meltable": false},
	&"crystal": {"density": 2.65, "friction": 0.30, "restitution": 0.42, "flammable": false, "conductive": true, "shatterable": true, "meltable": false},
}

func _ready() -> void:
	hp = max_hp
	_apply_material_physics()

func _apply_material_physics() -> void:
	var props: Dictionary = MATERIAL_PROPS.get(material_type, MATERIAL_PROPS[&"stone"])
	mass = maxf(1.0, float(props["density"]) * 12.0)
	var mat := PhysicsMaterial.new()
	mat.friction = float(props["friction"])
	mat.bounce = float(props["restitution"])
	physics_material_override = mat

func get_friction() -> float:
	if physics_material_override != null:
		return physics_material_override.friction
	return float(MATERIAL_PROPS.get(material_type, MATERIAL_PROPS[&"stone"])["friction"])

func apply_element(element: StringName, raw_damage: float) -> Dictionary:
	var out := {
		"ignited": false,
		"extinguished": false,
		"froze_water": false,
		"melted_ice": false,
		"conducted": false,
		"shattered": false,
		"damage_dealt": 0.0,
	}
	if broken:
		return out

	var props: Dictionary = MATERIAL_PROPS.get(material_type, MATERIAL_PROPS[&"stone"])
	var mult := 1.0

	match element:
		&"fire":
			temperature = minf(600.0, temperature + 140.0)
			if wet_timer > 0.0:
				wet_timer = maxf(0.0, wet_timer - 4.0)
				mult *= 0.65
			elif bool(props["flammable"]):
				burning_timer = maxf(burning_timer, 6.0)
				out["ignited"] = true
				mult *= 1.35
			if material_type == &"ice" or bool(props["meltable"]):
				material_type = &"water"
				frozen_timer = 0.0
				_apply_material_physics()
				out["melted_ice"] = true
		&"water":
			wet_timer = 8.0
			temperature = maxf(15.0, temperature - 110.0)
			if burning_timer > 0.0:
				burning_timer = 0.0
				out["extinguished"] = true
		&"ice":
			temperature = maxf(-40.0, temperature - 90.0)
			frozen_timer = 7.0
			if material_type == &"water":
				material_type = &"ice"
				_apply_material_physics()
				out["froze_water"] = true
		&"lightning":
			if bool(props["conductive"]) or wet_timer > 0.0:
				electrified_timer = 3.5
				out["conducted"] = true
				mult *= 1.55 if wet_timer > 0.0 else 1.25
		&"earth", &"physical":
			if material_type == &"glass" or material_type == &"crystal":
				mult *= 1.85

	var dmg := raw_damage * mult
	if material_type != &"water":
		hp = maxf(0.0, hp - dmg)
	out["damage_dealt"] = dmg
	if hp <= 0.0 and bool(props["shatterable"]):
		broken = true
		out["shattered"] = true
	return out

func _physics_process(delta: float) -> void:
	if broken:
		return
	if wet_timer > 0.0:
		wet_timer = maxf(0.0, wet_timer - delta)
	if frozen_timer > 0.0:
		frozen_timer = maxf(0.0, frozen_timer - delta)
	if electrified_timer > 0.0:
		electrified_timer = maxf(0.0, electrified_timer - delta)
	if burning_timer > 0.0:
		burning_timer = maxf(0.0, burning_timer - delta)
		hp = maxf(0.0, hp - 10.0 * delta)
		if hp <= 0.0:
			broken = true
