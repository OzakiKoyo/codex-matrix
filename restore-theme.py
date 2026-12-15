"""Restore only the local Codex appearance settings."""


import os
from pathlib import Path
import re
import tempfile
import tomllib


THEME = {
    "accent": "#38D363",
    "ink": "#A9EBBA",
    "surface": "#030603",
    "accentSource": "custom",
    "contrast": 60,
    "opaqueWindows": True,
}
FONT = '"Fusion Pixel 12px Mono zh-Hant", monospace'
SEMANTIC = {"diffAdded": "#1eff5a", "diffRemoved": "#fa423e", "skill": "#ad7bf9"}
MODES = {"appearanceTheme": "dark", "appearanceDarkCodeThemeId": "matrix"}
KEY = "appearanceDarkChromeTheme"


def update(original, restore=None):
    before = tomllib.loads(original)
    old_desktop = before.get("desktop", {})
    old_theme = old_desktop.get(KEY, {})
    desired = {
        **old_theme,
        **THEME,
        "fonts": {**old_theme.get("fonts", {}), **dict.fromkeys(("ui", "content", "code"), FONT)},
        "semanticColors": {**SEMANTIC, **old_theme.get("semanticColors", {})},
    }
    expected = {**before, "desktop": {**old_desktop, **MODES, KEY: desired}}
    if restore is None and before == expected:
        return original
    newline = "\r\n" if "\r\n" in original else "\n"
    assignments = {
        **{key: f'{key} = "{value}"' for key, value in MODES.items()},
        KEY: "appearanceDarkChromeTheme = { " + ", ".join(
            f"{key} = {render(value)}" for key, value in desired.items()
        ) + " }",
    }
    if restore is not None:
        desktop = dict(old_desktop)
        assignments = {}
        for k in (*MODES, KEY):
            desktop.pop(k, None)
            if k in restore:
                desktop[k] = restore[k]
                assignments[k] = f"{k} = {render(restore[k])}"
        expected = {**before, "desktop": desktop}
    lines = original.splitlines(keepends=True)
    result = []
    section = ""
    has_desktop = False
    for line in lines:
        header = re.match(r"^\s*\[([^\]]+)\]\s*(?:#.*)?$", line)
        if header:
            section = header[1]
            if section == "desktop":
                has_desktop = True
                result.append(line.rstrip("\r\n") + newline)
                result.extend(value + newline for value in assignments.values())
                continue
        if section == f"desktop.{KEY}" or section.startswith(f"desktop.{KEY}."):
            continue
        assignment = re.match(r"^\s*([\w-]+)\s*=", line)
        if section == "desktop" and assignment and assignment[1] in (*MODES, KEY):
            continue
        result.append(line)
    if not has_desktop:
        result.extend([newline, "[desktop]" + newline, *(value + newline for value in assignments.values())])
    updated = "".join(result)
    if tomllib.loads(updated) != expected:
        raise ValueError("The edit would change an unrelated setting.")
    return updated


def render(value):
    if isinstance(value, dict):
        return "{ " + ", ".join(f"{key} = {render(item)}" for key, item in value.items()) + " }"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, str):
        import json
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, int):
        return str(value)
    raise ValueError("Unsupported appearance setting")


if __name__ == "__main__":
    path = Path.home() / ".codex" / "config.toml"
    import json, sys
    path = Path(os.environ.get("CODEX_HOME") or path.parent) / "config.toml"
    if not path.is_file():
        raise SystemExit("Start Codex once first. Missing config.toml")
    original = path.read_bytes()
    decoded = original.decode("utf-8-sig")
    backup = path.parent / "matrix-original-appearance.json"
    if "--restore" in sys.argv:
        updated = update(decoded, json.loads(backup.read_text(encoding="utf-8")))
    else:
        desktop = tomllib.loads(decoded).get("desktop", {})
        updated = update(decoded)
        if not backup.exists():
            snapshot = {k:desktop[k] for k in (*MODES, KEY) if k in desktop}
            with backup.open("x", encoding="utf-8") as f:
                json.dump(snapshot, f)
    if updated != decoded:


        fd, temporary = tempfile.mkstemp(prefix=".matrix-theme-", dir=path.parent)
        try:
            encoding = "utf-8-sig" if original.startswith(b"\xef\xbb\xbf") else "utf-8"
            with os.fdopen(fd, "wb") as stream:
                stream.write(updated.encode(encoding))
            if path.read_bytes() != original:
                raise RuntimeError("Codex updated its configuration; run the shortcut again.")
            os.replace(temporary, path)
        finally:
            Path(temporary).unlink(missing_ok=True)
    if path.read_text(encoding="utf-8-sig") != updated.replace("\r\n", "\n"):
        raise RuntimeError("Configuration changed during verification")
    print("Original appearance restored" if "--restore" in sys.argv else "Matrix appearance verified")

