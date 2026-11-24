#!/usr/bin/env pwsh
# Hada 4ir bax t installe lmodel
$ErrorActionPreference = "Stop"

$ScriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
$d = (Resolve-Path (Join-Path $ScriptDir "..")).Path
$md = Join-Path $d "..\Model\timetablegen.whl"
$md = [System.IO.Path]::GetFullPath($md)

$DefaultVenvPy = Join-Path $d ".venv\Scripts\python.exe"
if ($args.Count -ge 1 -and -not [string]::IsNullOrWhiteSpace($args[0])) {
    $PY = $args[0]
} elseif (Test-Path -LiteralPath $DefaultVenvPy -PathType Leaf) {
    $PY = $DefaultVenvPy
} else {
    $PY = "python"
}

$pyCode = @'
import os, shutil, subprocess, sys, tempfile, zipfile

whl, py = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(whl) as z:
    meta = next(n for n in z.namelist() if n.endswith(".dist-info/METADATA"))
    version = next(
        line.split(": ", 1)[1].strip()
        for line in z.read(meta).decode("utf-8").splitlines()
        if line.startswith("Version:")
    )

tmp_dir = tempfile.mkdtemp()
tmp = os.path.join(tmp_dir, f"timetablegen-{version}-py3-none-any.whl")
shutil.copy2(whl, tmp)

if shutil.which("uv"):
    subprocess.check_call(["uv", "pip", "install", "--python", py, tmp])
else:
    subprocess.check_call([py, "-m", "pip", "install", tmp])
'@

$pyCode | & $PY - $md $PY
