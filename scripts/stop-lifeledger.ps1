Write-Host "Stopping LifeLedger..." -ForegroundColor Yellow

# Stop backend on port 8000
$backendConnection = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue

if ($backendConnection) {
    $backendPid = $backendConnection.OwningProcess | Select-Object -First 1
    Stop-Process -Id $backendPid -Force
    Write-Host "Stopped backend on port 8000"
} else {
    Write-Host "Backend not running"
}

# Stop frontend on port 8080
$frontendConnection = Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue

if ($frontendConnection) {
    $frontendPid = $frontendConnection.OwningProcess | Select-Object -First 1
    Stop-Process -Id $frontendPid -Force
    Write-Host "Stopped frontend on port 8080"
} else {
    Write-Host "Frontend not running"
}

Write-Host "LifeLedger stopped." -ForegroundColor Green