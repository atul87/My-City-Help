$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$src = Join-Path $root 'backend\data\civic_portal.db'
$backupDir = Join-Path $root 'backups'

if (-not (Test-Path $src)) {
    Write-Host "Database not found at $src"
    exit 1
}

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
$dest = Join-Path $backupDir ("civic_{0}.db" -f (Get-Date -Format 'yyyyMMdd_HHmmss'))
Copy-Item $src $dest
Write-Host "Backup saved: $dest"
