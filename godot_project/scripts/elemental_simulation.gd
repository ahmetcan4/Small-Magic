class_name ElementalSimulation
extends RefCounted

## 9-element combat and environmental reaction solver shared across arena entities.

const ELEMENTS: PackedStringArray = [
	"fire", "water", "ice", "lightning", "wind", "earth", "light", "darkness", "void"
]

static func resolve_area_reaction(
	bodies: Array[MaterialPhysicsBody],
	origin: Vector3,
	radius: float,
	element: StringName,
	damage: float
) -> Array[Dictionary]:
	var events: Array[Dictionary] = []
	var conductive_sources: Array[MaterialPhysicsBody] = []

	for body in bodies:
		if body == null or body.broken:
			continue
		if body.global_position.distance_to(origin) > radius:
			continue
		var res := body.apply_element(element, damage)
		events.append({"body": body, "result": res})
		if bool(res["conducted"]):
			conductive_sources.append(body)

		if element == &"wind" and not body.freeze:
			var push_dir := (body.global_position - origin)
			push_dir.y = 0.35
			body.apply_central_impulse(push_dir.normalized() * 14.0)

	# Chain lightning to nearby conductive or wet objects
	if element == &"lightning" and conductive_sources.size() > 0:
		for src in conductive_sources:
			for target in bodies:
				if target == null or target.broken or target == src:
					continue
				var props: Dictionary = MaterialPhysicsBody.MATERIAL_PROPS.get(target.material_type, {})
				if not bool(props.get("conductive", false)) and target.wet_timer <= 0.0:
					continue
				if target.global_position.distance_to(src.global_position) <= 6.0:
					var chain_res := target.apply_element(&"lightning", damage * 0.45)
					events.append({"body": target, "result": chain_res, "chained": true})

	return events
