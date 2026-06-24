# Stops the AnotherChart demo (Vite dev server).
# Kills the saved PID's process tree, then falls back to whatever owns the port.
$ErrorActionPreference = 'SilentlyContinue'

$root    = Split-Path -Parent $PSScriptRoot
$port    = 5173
$pidFile = Join-Path $root '.demo-server.pid'
$stopped = $false

# 1) Saved PID (kill the whole tree so the child node/vite dies too).
if (Test-Path $pidFile) {
    $procId = (Get-Content $pidFile | Select-Object -First 1).Trim()
    if ($procId) {
        & taskkill /PID $procId /T /F | Out-Null
        if ($LASTEXITCODE -eq 0) { $stopped = $true }
    }
    Remove-Item $pidFile -Force
}

# 2) Fallback: anything still listening on the port.
$conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
foreach ($c in $conns) {
    & taskkill /PID $c.OwningProcess /T /F | Out-Null
    $stopped = $true
}

if ($stopped) {
    Write-Host "Demo server stopped."
} else {
    Write-Host "No demo server was running."
}
