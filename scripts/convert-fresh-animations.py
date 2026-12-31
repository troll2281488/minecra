#!/usr/bin/env python3
"""Convert a safe subset of OptiFine CEM geometry into the native mob model schema."""
from __future__ import annotations
import json
import pathlib
import sys

MOBS = ("zombie", "skeleton", "creeper", "spider", "enderman")

def convert_node(node: dict, fallback_id: str, stats: dict) -> dict:
    name = node.get("id") or fallback_id
    translate = node.get("translate", [0, 0, 0])
    bone = {
        "pose": {"offset": [float(v) for v in translate[:3]]},
        "cubes": [],
        "children": {},
    }
    for box in node.get("boxes", []):
        coordinates, uv = box.get("coordinates"), box.get("textureOffset")
        if not (isinstance(coordinates, list) and len(coordinates) >= 6
                and isinstance(uv, list) and len(uv) >= 2):
            continue
        bone["cubes"].append({
            "origin": [float(v) for v in coordinates[:3]],
            "size": [float(v) for v in coordinates[3:6]],
            "uv": [float(uv[0]), float(uv[1])],
        })
        stats["cubes"] += 1
    for index, child in enumerate(node.get("submodels", [])):
        child_id = child.get("id") or f"{name}_sub{index}"
        key, suffix = child_id, 2
        while key in bone["children"]:
            key, suffix = f"{child_id}_{suffix}", suffix + 1
        bone["children"][key] = convert_node(child, key, stats)
    return bone

def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("usage: convert-fresh-animations.py <cem-source-dir> <output-dir>")
    source, output = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    output.mkdir(parents=True, exist_ok=True)
    models = []
    for mob in MOBS:
        data = json.loads((source / f"{mob}.jem").read_text(encoding="utf-8"))
        root = {"pose": {"offset": [0, 0, 0]}, "cubes": [], "children": {}}
        stats = {"cubes": 0}
        for index, part in enumerate(data.get("models", [])):
            part_id = part.get("id") or part.get("part") or f"part_{index}"
            key, suffix = part_id, 2
            while key in root["children"]:
                key, suffix = f"{part_id}_{suffix}", suffix + 1
            root["children"][key] = convert_node(part, key, stats)
        model = {
            "id": f"minecraft:{mob}",
            "textureSize": data.get("textureSize", [64, 32]),
            "layers": {"main": {"root": root}},
        }
        relative = f"fresh-animations/{mob}.json"
        target = output / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(model, separators=(",", ":")) + "\n", encoding="utf-8")
        models.append(relative)
        print(f"{mob}: {stats['cubes']} cubes")
    manifest = {
        "source": "Fresh Animations 1.11.26.1 (CEM geometry conversion)",
        "commit": "freshanimations_v1.11_26.1",
        "minecraftVersion": "1.17.1",
        "models": models,
        "animations": [],
    }
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
