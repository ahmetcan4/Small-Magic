class_name SpellNodeGraphRunner
extends RefCounted

## Data-only visual node spell graph validator and conditional evaluator.
## Never parses or executes arbitrary code strings.

const VALID_KINDS := [
	"element_source", "shape", "behavior", "trigger", "condition", "timer",
	"physics_force", "elemental_reaction", "area_effect", "explosion", "vfx", "sfx", "spell_output"
]

static func validate_graph(graph: Dictionary) -> Dictionary:
	var nodes: Array = graph.get("nodes", [])
	var edges: Array = graph.get("edges", [])
	if nodes.is_empty():
		return {"ok": false, "errors": ["Graph contains no nodes."]}
	if nodes.size() > 32 or edges.size() > 48:
		return {"ok": false, "errors": ["Graph exceeds complexity limit (max 32 nodes, 48 edges)."]}

	var node_map := {}
	var has_output := false
	for n in nodes:
		if typeof(n) != TYPE_DICTIONARY:
			return {"ok": false, "errors": ["Invalid node entry."]}
		var nid := str(n.get("id", ""))
		var kind := str(n.get("kind", ""))
		if nid.is_empty() or not VALID_KINDS.has(kind):
			return {"ok": false, "errors": ["Unsupported node kind: " + kind]}
		node_map[nid] = n
		if kind == "spell_output":
			has_output = true

	if not has_output:
		return {"ok": false, "errors": ["Missing spell_output sink node."]}

	# Build adjacency and run DFS 3-color cycle check
	var adj := {}
	for nid in node_map.keys():
		adj[nid] = []
	for e in edges:
		var from_id := str(e.get("fromNodeId", ""))
		var to_id := str(e.get("toNodeId", ""))
		if not node_map.has(from_id) or not node_map.has(to_id):
			return {"ok": false, "errors": ["Edge connects unknown node IDs."]}
		adj[from_id].append(to_id)

	var state := {} # 0=unvisited, 1=visiting, 2=done
	for nid in node_map.keys():
		if _has_cycle(nid, adj, state):
			return {"ok": false, "errors": ["Graph contains a cycle."]}

	return {"ok": true, "errors": []}

static func _has_cycle(nid: String, adj: Dictionary, state: Dictionary) -> bool:
	var st: int = int(state.get(nid, 0))
	if st == 1:
		return true
	if st == 2:
		return false
	state[nid] = 1
	for nxt in adj[nid]:
		if _has_cycle(nxt, adj, state):
			return true
	state[nid] = 2
	return false

static func evaluate_conditions(graph: Dictionary, ctx: Dictionary) -> Dictionary:
	var out := {
		"spawn_chain_lightning": false,
		"spawn_explosion": false,
		"spawn_fragments": false,
		"trigger_freeze_field": false,
	}
	var nodes: Array = graph.get("nodes", [])
	for n in nodes:
		if str(n.get("kind", "")) != "condition":
			continue
		var params: Dictionary = n.get("params", {})
		var cond := str(params.get("condition", ""))
		var passed := false
		match cond:
			"target_is_wet":
				passed = bool(ctx.get("target_is_wet", false))
			"target_is_burning":
				passed = bool(ctx.get("target_is_burning", false))
			"target_is_frozen":
				passed = bool(ctx.get("target_is_frozen", false))
			"hit_wall":
				passed = bool(ctx.get("hit_wall", false))
			"in_water":
				passed = bool(ctx.get("in_water", false))
		if passed:
			if cond == "target_is_wet" or cond == "in_water":
				out["spawn_chain_lightning"] = true
			if cond == "hit_wall":
				out["spawn_explosion"] = true
				out["spawn_fragments"] = true
			if cond == "target_is_frozen":
				out["trigger_freeze_field"] = true
	return out
