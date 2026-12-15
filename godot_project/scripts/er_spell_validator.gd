class_name ErSpellValidator
extends RefCounted

## Strict data-only .er-spell JSON validator matching TypeScript customSpellSchema.ts.

const MAX_PAYLOAD_BYTES := 65536
const FORBIDDEN_KEYS := ["__proto__", "constructor", "prototype"]
const SCRIPT_MARKERS := ["<script", "javascript:", "eval(", "function("]

static func parse_and_validate(raw_json: String) -> Dictionary:
	if raw_json.length() > MAX_PAYLOAD_BYTES:
		return {"ok": false, "error": "Payload exceeds 64KB limit."}
	var lower := raw_json.to_lower()
	for marker in SCRIPT_MARKERS:
		if lower.contains(marker):
			return {"ok": false, "error": "Executable markup or script pattern rejected."}
	for bad_key in FORBIDDEN_KEYS:
		if raw_json.contains("\"" + bad_key + "\""):
			return {"ok": false, "error": "Forbidden prototype key rejected."}

	var parsed: Variant = JSON.parse_string(raw_json)
	if typeof(parsed) != TYPE_DICTIONARY:
		return {"ok": false, "error": "Invalid JSON object."}
	var data: Dictionary = parsed

	if int(data.get("formatVersion", 0)) != 1:
		return {"ok": false, "error": "Unsupported formatVersion."}
	var particle_count := int(data.get("particleCount", 0))
	var physics_limit := int(data.get("physicsObjectLimit", 0))
	if particle_count < 10 or particle_count > 300:
		return {"ok": false, "error": "particleCount out of allowed range [10..300]."}
	if physics_limit < 0 or physics_limit > 24:
		return {"ok": false, "error": "physicsObjectLimit out of allowed range [0..24]."}

	if data.has("nodeGraph") and typeof(data["nodeGraph"]) == TYPE_DICTIONARY:
		var check := SpellNodeGraphRunner.validate_graph(data["nodeGraph"])
		if not bool(check["ok"]):
			return {"ok": false, "error": "Invalid nodeGraph: " + ", ".join(check["errors"])}

	return {"ok": true, "spell": data}
