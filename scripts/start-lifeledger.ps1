$ProjectRoot = "C:\Users\Administrator\Documents\myworks\newcodeprojects\lifeledger"

$BackendPath = "$ProjectRoot\backend"
$FrontendPath = "$ProjectRoot\frontend\lifeledgerui1"

$BackendPort = 8000
$FrontendPort = 8080
$FrontendUrl = "http://localhost:8080/index.html"

function Wait-For-Port {
    param (
        [int]$Port,
        [string]$Name,
        [int]$TimeoutSeconds = 60
    )

    Write-Host "Waiting for $Name on port $Port..."

    $startTime = Get-Date

    while (((Get-Date) - $startTime).TotalSeconds -lt $TimeoutSeconds) {
        $connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue

        if ($connection) {
            Write-Host "$Name is ready on port $Port" -ForegroundColor Green
            return $true
        }

        Start-Sleep -Seconds 1
    }

    Write-Host "$Name did not start within $TimeoutSeconds seconds" -ForegroundColor Red
    return $false
}

Write-Host "Starting LifeLedger..." -ForegroundColor Green

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd `"$BackendPath`"; .\.venv\Scripts\activate; uvicorn app.main:app --port $BackendPort"
)

$backendReady = Wait-For-Port -Port $BackendPort -Name "Backend" -TimeoutSeconds 45

if (-not $backendReady) {
    Write-Host "Backend failed to start. Not starting frontend." -ForegroundColor Red
    exit
}

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd `"$FrontendPath`"; npm start"
)

$frontendReady = Wait-For-Port -Port $FrontendPort -Name "Frontend" -TimeoutSeconds 90

if ($frontendReady) {
    Start-Process "chrome.exe" $FrontendUrl
    Write-Host "LifeLedger opened in Chrome." -ForegroundColor Green
}
else {
    Write-Host "Frontend failed to start. Chrome not opened." -ForegroundColor Red
}