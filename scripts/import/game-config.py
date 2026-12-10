"""Import selected Dirt Town configuration facts from an unpacked directory."""

import argparse
import hashlib
import json
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "src/data"
MACHINES = dict(
    excavator="excavator", screener="screener", snowmobile="snowmobile",
    **{
        "crawler-dozer": "dozer", "large-wheel-loader": "large_loader",
        "articulated-hauler": "hauler", "single-drum-roller": "compactor",
        "pickup-truck": "truck", "hooklift-truck": "hooklift", "dirt-bike": "dirtbike",
        "track-feeder": "feeder", "wheeled-crusher": "wheeled_crusher",
        "forward-station": "forward_station", "wheel-loader": "medium_loader",
        "farm-tractor": "tractor", "tracked-carrier": "bandvagn",
    },
)
ATTACHMENTS = {
    "breaker": ("breaker", ("bucket", "hammer")), "rock-claw": ("rock_claw", None),
    "tiltrotator": ("excavator", ("tiltrotator",)), "rock-bucket": ("rock_bucket", ("bucket",)),
    "planing-bucket": ("planing_bucket", ("bucket",)),
    "digging-bucket": ("excavator", ("bucket",)),
    "loader-planing-bucket": ("loader_planing_bucket", ("bucket", "attachments")),
    "loader-rock-bucket": ("loader_rock_bucket", ("bucket", "attachments")),
    "large-loader-bucket": ("large_loader", ("bucket", "attachments")),
    "blade": ("dozer", ("blade",)), "winch": ("truck", ("winch",)),
    "tipper-body": ("tipper", None), "creek-pipe": ("pipe", ("pipe",)),
    "pallet-forks": ("medium_loader", ("forks",)),
    "wheel-loader-bucket": ("medium_loader", ("bucket", "attachments")),
    "flipper-bucket": ("medium_loader", ("flipper",)),
    "jib": ("medium_loader", ("jib",)),
    "angle-plow": ("large_loader", ("blade", "attachments")),
    "truck-plow": ("truck_plow", None), "reversible-plow": ("tractor", ("plow",)),
    "front-loader": ("tractor", ("loader",)), "front-loader-bucket": ("tractor", ("loader",)),
    "front-loader-forks": ("tractor", ("loader",)),
    "tipping-trailer": ("tipping_trailer", None), "bale-trailer": ("bale_trailer", None),
    "flatrack": ("flatrack", None),
}
SHOP = {"single-drum-roller": "compactor", "creek-pipe": "pipe", "pallet-forks": "forks"}
ORES = {"ironstone": "rusty_ore", "northeast-ironstone": "rusty_ore_2", "azurite": "blue_ore_2"}
SPAWNS = {
    "Crawler Dozer": ("spawn", "dozer"), "Articulated Hauler": ("spawn", "hauler"),
    "Pickup Truck": ("spawn", "truck"), "Excavator": ("spawn", "excavator"),
    "Dirt Bike": ("spawn", "dirtbike"), "Hooklift Truck (east)": ("spawn", "hooklift"),
    "Hooklift Truck (west)": ("spawn", "hooklift_2"), "Track Feeder": ("machine", "feeder"),
    "Rock Claw": ("attachment", "rock_claw"),
    "Wheeled Crusher": ("spawn", "wheeled_crusher"), "Breaker": ("spawn", "breaker"),
    "Forward Station": ("attachment", "forward_station"),
}
MISSIONS = {
    "valley": {0: "ore", 1: "quartz", 2: "swamp", 3: "the-gap", 4: "crusher",
               5: "rescue-the-excavator", 7: "up-the-hill-part-2", 8: "sand-beach"},
    "flower-hill": {0: "sand-haul-and-more"},
}
ZONE_NAMES = {
    "task:1": "East Quartz Pillar", "task:3": "Southwest Quartz Pillar",
    "task:4": "West Quartz Pillar", "task:5": "East Swamp Drainage Zone",
    "task:6": "The Gap", "task:11": "Excavator Rescue Zone",
    "task:13": "Hilltop Clearing", "task:15": "Sand Beach",
}


def read_local(name):
    return json.loads((ROOT / (name + ".json")).read_text(encoding="utf-8-sig"))


def write_local(name, data):
    path = ROOT / (name + ".json")
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def read_toml(path):
    with path.open("rb") as stream:
        return tomllib.load(stream)


def numeric_fields(data):
    return {
        key: value for key, value in data.items()
        if not key.startswith(("color", "trim", "vary_color"))
        and (
            isinstance(value, (bool, float, int))
            or isinstance(value, list) and 0 < len(value) <= 12
            and all(type(item) in (float, int) for item in value)
        )
    }


def technical_config(path, pack, sections=None):
    data = read_toml(pack / path)
    groups = {}
    if sections is None:
        if root_fields := numeric_fields(data):
            groups["general"] = root_fields
        sections = [section for section in data if isinstance(data[section], dict) and section != "paint"]
    for section in sections:
        if values := numeric_fields(data[section]):
            groups[section] = values
    return {"file": path, "groups": groups}


def hex_color(rgb):
    return "#" + "".join(f"{round(channel * 255):02x}" for channel in rgb)


def shop_number(slug, shop):
    return shop.get(SHOP.get(slug, slug.replace("-", "_")), {}).get("price")


def import_machines(pack, shop, output):
    machines = read_local("machines/machines")
    details = read_local("machines/details")
    paint = read_local("wiki/paint")
    refs = {}
    for item in machines:
        slug = item["slug"]
        filename = "machines/" + MACHINES[slug] + ".toml"
        refs[slug] = technical_config(filename, pack)
        config = read_toml(pack / filename)
        special = config.get("dirtbike", config.get("snowmobile", {}))
        drive = config.get("drive", {})
        body = config.get("body", {})
        mass = special.get("mass", body.get("mass", config.get("frame", {}).get("mass")))
        for front, rear in (("mass_front", "mass_rear"), ("front_mass", "rear_mass")):
            if front in body and rear in body:
                mass = body[front] + body[rear]
        if mass is not None and slug != "track-feeder":
            item["mass"] = mass / 1000
        if (power := special.get("power", drive.get("power"))) is not None:
            item["power"] = power / 1000
        speed = special.get("top_speed", drive.get("top_speed", drive.get("max_speed")))
        if slug == "dirt-bike":
            speed = max(special["gear_speeds"])
        if speed is not None:
            details[slug]["speed"] = round(speed * 3.6, 2)
        if (price := shop_number(slug, shop)) is not None and item.get("available", True):
            item["price"] = price
        if slug in paint["machines"]:
            paint["machines"][slug] = {name: hex_color(color) for name, color in config["paint"].items()}
    paint["fees"] = shop["paint"]
    paint["sprayColors"] = {
        color["key"]: hex_color(color["color"]) for color in read_toml(pack / "paints.toml")["paint"]
    }
    output.update({"machines/machines": machines, "machines/details": details, "wiki/paint": paint})
    return refs


def import_attachments(pack, shop, output):
    refs = {}
    for file in ("wiki/attachments", "wiki/attachment-configurations"):
        entries = read_local(file)
        for item in entries:
            slug = item["slug"]
            model, groups = ATTACHMENTS[slug]
            refs[slug] = technical_config("machines/" + model + ".toml", pack, groups)
            if (price := shop_number(slug, shop)) is not None:
                if item.get("available", True):
                    item["price"] = price
                else:
                    refs[slug]["groups"]["shop"] = {"unlisted_price": price}
        output[file] = entries
    return refs


def import_materials(pack, output):
    filename = "materials/materials.toml"
    source = read_toml(pack / filename)
    materials = {item["name"]: item for item in source["material"]}
    entries = read_local("wiki/materials")
    refs, soils = {}, {}
    for item in entries:
        slug = item["slug"]
        game_id = ORES.get(slug, slug.replace("-", "_"))
        data = materials[game_id]
        price = data.get("price", -1)
        item["price"] = price if price >= 0 else None
        item["density"] = data["bulk_density"]
        item["colors"] = [hex_color(data[key]) for key in ("color", "shade", "light")]
        soils[slug] = [data["repose_deg"], round(data.get("swell", 0) * 100, 6),
                       data["bearing"] / 1000, data["cut"] / 1000]
        fields = numeric_fields(data)
        fields.pop("price", None)
        refs[slug] = {"file": filename, "gameId": game_id, "groups": {"soil physics": fields}}
    assert len(entries) == len(materials)
    output.update({"wiki/materials": entries, "wiki/material-properties": soils})
    return refs, source["alias"]


def import_sites(pack, output):
    refs, mission_refs = {}, {}
    regions = read_local("maps/sites")
    missions = read_local("missions/missions")
    rewards = read_local("missions/objectives")
    machine_slugs = {key: slug for slug, key in MACHINES.items()}
    for region in regions:
        slug = region["slug"]
        name = slug.replace("-", "_")
        filename = f"sites/{name}/{name}.toml"
        raw = pack / filename
        data = read_toml(raw)
        spawns, placements, tasks, titles = {}, {}, {}, {}
        if mission := data.get("mission"):
            tasks[0] = {f"task:{i}": row for i, row in enumerate(mission["task"])}
            titles[0] = mission["title"]
        for row in data["recipe"]:
            if row.get("disabled"):
                continue
            tool, mission_id = row["tool"], row.get("mission", 0)
            if tool == "site_rect":
                region["bounds"] = row["rect"]
            elif tool == "spawn":
                spawns[row["machine"]] = row
            elif tool == "spawn_delete":
                spawns.pop(row["machine"], None)
            elif tool in ("attachment", "machine") and "name" in row:
                placements[tool, row["name"]] = row
            elif tool in ("task_add", "task_set"):
                current = tasks.setdefault(mission_id, {})
                current[row["id"]] = {**current.get(row["id"], {}), **row}
            elif tool == "task_delete":
                tasks[mission_id].pop(row["id"], None)
            elif tool == "task_move":
                current = list(tasks[mission_id].items())
                index = next(i for i, (key, _) in enumerate(current) if key == row["id"])
                entry = current.pop(index)
                current.insert(row["pos"], entry)
                tasks[mission_id] = dict(current)
            elif tool == "mission_set":
                titles[mission_id] = row.get("title") or titles.get(mission_id, "")
            elif tool == "mission_delete":
                titles.pop(mission_id, None)
                tasks.pop(mission_id, None)
        assert titles.keys() == MISSIONS[slug].keys()
        assert len(region["bounds"]) == 4
        overlay = {}
        for point in region["points"]:
            label = point[0]
            mapping = ("spawn", "large_loader_2" if slug == "valley" else "large_loader") if label == "Large Wheel Loader" else SPAWNS.get(label)
            if mapping:
                tool, key = mapping
                row = spawns[key] if tool == "spawn" else placements[mapping]
                point[2:4] = [row[k] for k in ("x", "z")]
                overlay[label] = {"yaw": row["yaw_deg"], "state": "Owned" if row.get("own") == "owned" else
                                  "Locked facility" if point[1] == "Facilities" and slug == "valley" else "On site",
                                  **({"forwardStation": True} if row.get("forward_station") == "hitched" else {})}
        for mission_id, mission_slug in MISSIONS[slug].items():
            mapped_tasks = []
            for index, (task_id, row) in enumerate(tasks[mission_id].items()):
                key_names = ZONE_NAMES if slug == "valley" else {"task:0": "Sand Delivery Pad", "task:3": "Boulder Hill Target"}
                point = next((pt for pt in region["points"] if pt[0] == key_names.get(task_id)), None)
                if point:
                    point[2:4] = [row[k] for k in ("x", "z")]
                task = {"kind": row.get("kind", row.get("type")), "pay": row.get("pay", 0),
                        "fields": {key: value for key, value in numeric_fields(row).items()
                                   if key not in ("mission", "pay")}}
                if point:
                    task["label"] = point[0]
                elif mission_slug == "ore":
                    task["label"] = {"rusty_ore": "Central Ironstone", "blue_ore_2": "Northwest Azurite",
                                     "rusty_ore_2": "Northeast Ironstone"}[row["material"]]
                if material := row.get("material"):
                    task["material"] = material
                if machine := row.get("machine"):
                    task["machine"] = machine_slugs[machine]
                mapped_tasks.append(task)
                if mission_slug == "sand-beach":
                    assert (task["kind"], index) in (("clear", 0), ("cover", 1))
                    rewards[mission_slug][index][2] = f"{task['pay']:,}"
                if mission_slug == "sand-haul-and-more":
                    assert task["kind"] == ("fill", "find", "jump", "rock")[index]
                    rewards[mission_slug][index][2] = f"{task['pay']:,}"
            mission_refs[mission_slug] = {"file": filename, "tasks": mapped_tasks}
            if mission_slug == "ore":
                for index, task in enumerate(mapped_tasks):
                    rewards[mission_slug][index] = [task["label"], f"{task['fields']['tonnes']} t", "Material sale"]
            if mission_slug == "quartz":
                rewards[mission_slug] = [[task["label"], f"Remove {task['fields']['share']:.0%} above ground", "—"]
                                         for task in mapped_tasks]
            total = sum(task["pay"] for task in mapped_tasks)
            next(m for m in missions if m["slug"] == mission_slug)["price"] = total or None
        versions = read_toml(pack / f"sites/{name}.versions.toml")["version"]
        layers = next((item for item in reversed(data["recipe"])
                       if item["tool"] == "site_set" and item.get("kind") == "layers"
                       and not item.get("disabled")), None)
        refs[slug] = {"file": filename, "sha256": hashlib.sha256(raw.read_bytes()).hexdigest(),
                      "mapVersion": versions[-1]["date"], "cellSize": data["site"]["cell_size"],
                      "spawnInfo": overlay,
                      "spawnRecords": [{"id": key, "x": row["x"], "z": row["z"], "yaw": row["yaw_deg"],
                                        "ownership": row.get("own", "")}
                                       for key, row in spawns.items()],
                      "placementRecords": [{"kind": kind, "id": key, "x": row["x"], "z": row["z"],
                                            "yaw": row["yaw_deg"]}
                                           for (kind, key), row in placements.items()],
                      "groundLayers": [{"material": material, "thickness": depth, "density": density}
                                       for material, depth, density in zip(layers["materials"], layers["thicknesses"], layers["densities"], strict=True)]
                      if layers else data["site"]["layers"]}
    output.update({"maps/sites": regions, "missions/missions": missions, "missions/objectives": rewards})
    return refs, mission_refs


def main(pack):
    shop = read_toml(pack / "shop.toml")
    output = {}
    machines = import_machines(pack, shop, output)
    attachments = import_attachments(pack, shop, output)
    materials, aliases = import_materials(pack, output)
    sites, missions = import_sites(pack, output)
    bindings = read_toml(pack / "bindings.toml")
    bindings.pop("version")
    bindings.pop("dev", None)
    controls = read_toml(pack / "controls.toml")
    controls = {key: numeric_fields(values) for key, values in controls.items()}
    output["game-config/roads"] = import_roads(pack)
    output["game-config/pack"] = {"machines": machines, "attachments": attachments,
                                  "materials": materials, "aliases": aliases,
                                  "sites": sites, "missions": missions, "bindings": bindings,
                                  "controls": controls, "loadout": read_toml(pack / "loadout.toml")["loadout"],
                                  "achievements": read_toml(pack / "achievements.toml")}
    for name, data in output.items():
        write_local(name, data)


def import_roads(pack):
    data = read_toml(pack / "roads.toml")
    return {
        "grade": data["grade"],
        "surfaces": {
            key: {"density": data[key]["density"],
                  "layers": [{"material": material, "depth": depth}
                             for material, depth in zip(data[key]["materials"], data[key]["thicknesses"], strict=True)]}
            for key in ("paved", "dirt", "path", "paved_path", "rail")
        },
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("unpacked_directory", type=Path)
    main(parser.parse_args().unpacked_directory.resolve(strict=True))
