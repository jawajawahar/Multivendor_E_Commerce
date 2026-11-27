# Multi-Vendor E-Commerce Stop Script
Write-Host "Stopping all running marketplace services (Java & Node)..." -ForegroundColor Yellow
Get-Process -Name java -ErrorAction SilentlyContinue | Stop-Process -Force
Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -like "*Next*" -or $_.CommandLine -like "*next*" } | Stop-Process -Force
Write-Host "All marketplace services stopped cleanly." -ForegroundColor Green
