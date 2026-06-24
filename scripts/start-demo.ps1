# Starts the AnotherChart demo (Vite dev server) in the background.
# Idempotent: re-running while it's up just reports the URL.
$ErrorActionPreference = 'Stop'

$root    = Split-Path -Parent $PSScriptRoot   # scripts/ -> project root
$port    = 5173
$url     = "http://localhost:$port/"
$pidFile = Join-Path $root '.demo-server.pid'

Set-Location $root

# Already running?
if (Test-Path $pidFile) {
    $existing = (Get-Content $pidFile | Select-Object -First 1).Trim()
    if ($existing -and (Get-Process -Id $existing -ErrorAction SilentlyContinue)) {
        Write-Host "Demo already running (PID $existing) -> $url"
        exit 0
    }
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}

# First-run dependency install
if (-not (Test-Path (Join-Path $root 'node_modules'))) {
    Write-Host 'Installing dependencies (first run, one-time)...'
    & npm.cmd install
}

Write-Host "Starting AnotherChart demo on $url ..."
$proc = Start-Process -FilePath 'npm.cmd' `
    -ArgumentList 'run', 'dev', '--', '--port', "$port" `
    -PassThru -WindowStyle Hidden
$proc.Id | Out-File -FilePath $pidFile -Encoding ascii

Write-Host ""
Write-Host "  Started (PID $($proc.Id))."
Write-Host "  Open:  $url"
Write-Host "  Stop:  scripts\stop-demo.cmd   (or: npm run demo:stop)"
