$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$python = Join-Path $root '.venv\Scripts\python.exe'

if (-not (Test-Path $python)) {
    py -m venv (Join-Path $root '.venv')
}

& $python -m pip install --upgrade pip
& $python -m pip install -r (Join-Path $root 'backend\requirements.txt')
& $python (Join-Path $root 'backend\seed_data.py')
& $python -m pytest (Join-Path $root 'backend\tests') -q

Write-Host 'Setup complete. Run .\start.ps1 and open http://localhost:5000'
