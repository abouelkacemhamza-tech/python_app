#!/usr/bin/env bash
# Hada 4ir bax t installe lmodel 
set -euo pipefail
d="$(cd "$(dirname "$0")/.." && pwd)"
md="$d/../Model/timetablegen.whl"
PY="${1:-$([ -x "$d/.venv/bin/python" ] && echo "$d/.venv/bin/python" || echo python3)}"

"$PY" - "$md" "$PY" <<'EOF'
import os, shutil, subprocess, sys, tempfile, zipfile

whl, py = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(whl) as z:
    meta = next(n for n in z.namelist() if n.endswith(".dist-info/METADATA"))
    version = next(l.split(": ", 1)[1].strip()
                   for l in z.read(meta).decode().splitlines() if l.startswith("Version:"))
tmp = os.path.join(tempfile.mkdtemp(), f"timetablegen-{version}-py3-none-any.whl")
shutil.copy(whl, tmp)
if shutil.which("uv"):
    subprocess.check_call(["uv", "pip", "install", "--python", py, tmp])
else:
    subprocess.check_call([py, "-m", "pip", "install", tmp])
EOF
