# Run INSIDE the Unreal Editor (Output Log → Python, or -ExecutePythonScript).
# Imports PNG/WAV twins from Content/<Game>/ImportStaging/Polyasset/
# into /Game/<Game>/Imported/Polyasset/. Additive. Does not delete staging.
#
# The web client remains the ship. This only feeds the parallel UE5 path.
#
#   import_polyasset.run()
from __future__ import annotations

import json
from pathlib import Path


def _game_dir():
    try:
        import unreal  # type: ignore
        proj = Path(unreal.Paths.project_dir())
    except Exception:
        return None
    content = proj / "Content"
    skip = {"collections", "developers", "engine"}
    kids = [p for p in content.iterdir() if p.is_dir() and p.name.lower() not in skip]
    return kids[0] if kids else content


def run(destination="/Game/Imported/Polyasset"):
    import unreal  # type: ignore

    game = _game_dir()
    if game is None:
        unreal.log_error("polyasset: not running inside UE")
        return
    staging = game / "ImportStaging" / "Polyasset"
    art = staging / "Art"
    audio = staging / "Audio"
    if not art.is_dir() and not audio.is_dir():
        unreal.log_warning(f"polyasset: nothing at {staging}")
        return

    tools = unreal.AssetToolsHelpers.get_asset_tools()
    tasks = []

    def task_for(path: Path, dest: str):
        t = unreal.AssetImportTask()
        t.set_editor_property("filename", str(path))
        t.set_editor_property("destination_path", dest)
        t.set_editor_property("automated", True)
        t.set_editor_property("replace_existing", False)
        t.set_editor_property("save", True)
        return t

    if art.is_dir():
        for p in art.glob("*.png"):
            tasks.append(task_for(p, destination + "/Art"))
    if audio.is_dir():
        for p in audio.glob("*.wav"):
            tasks.append(task_for(p, destination + "/Audio"))
    if not tasks:
        unreal.log_warning("polyasset: staging folders empty")
        return
    tools.import_asset_tasks(tasks)
    unreal.log(f"polyasset: imported {len(tasks)} assets → {destination}")
    man = game / "Bridge" / "polyasset_manifest.json"
    if man.is_file():
        data = json.loads(man.read_text(encoding="utf-8"))
        unreal.log(f"polyasset: manifest {data.get('written')}  {len(data.get('entries') or [])} rows")


if __name__ == "__main__":
    run()
