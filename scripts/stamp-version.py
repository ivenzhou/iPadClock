"""Stamp the deployment files using Conventional Commits on main."""
import json
import re
import subprocess
from pathlib import Path

history = subprocess.check_output(
    ["git", "log", "--first-parent", "--reverse", "--format=%s%x00%b%x00"],
    text=True,
).strip().split("\0")

major, minor, patch = 1, 0, 0
for index in range(2, len(history) - 1, 2):
    subject, body = history[index].strip(), history[index + 1]
    if re.match(r"^\w+(?:\([^)]*\))?!:", subject) or re.search(
        r"^BREAKING[ -]CHANGE:", body, re.MULTILINE
    ):
        major, minor, patch = major + 1, 0, 0
    elif re.match(r"^feat(?:\([^)]*\))?:", subject):
        minor, patch = minor + 1, 0
    else:
        patch += 1

build = len(history) // 2
version = f"v{major}.{minor}.{patch} b{build}"
index = Path("index.html")
index.write_text(index.read_text().replace(
    '<meta name="clock-version" content="">',
    f'<meta name="clock-version" content="{version}">',
))
Path("version.json").write_text(json.dumps({"version": version}) + "\n")
print(version)
