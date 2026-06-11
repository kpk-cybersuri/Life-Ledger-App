$ProjectRoot = "C:\Users\Administrator\Documents\myworks\newcodeprojects\lifeledger"

$BackendPath = "$ProjectRoot\backend"
$FrontendPath = "$ProjectRoot\frontend\lifeledgerui1"

Write-Host "Starting LifeLedger..." -ForegroundColor Green

# Start backend
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd `"$BackendPath`"; .\.venv\Scripts\activate; uvicorn app.main:app --port 8000"
)

Start-Sleep -Seconds 3

# Start frontend
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd `"$FrontendPath`"; npm start"
)

Start-Sleep -Seconds 5

# Open browser
Start-Process "chrome.exe" "http://localhost:8080/index.html"

Write-Host "LifeLedger started." -ForegroundColor Green