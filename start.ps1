$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$python = Join-Path $root '.venv\Scripts\python.exe'

if (-not (Test-Path $python)) {
    throw 'Python environment not found. Run .\setup.ps1 first.'
}

Set-Location (Join-Path $root 'backend')
& $python seed_data.py
& $python run.py
