# Multi-Vendor E-Commerce Full-Stack Startup Script
$baseDir = "C:\Users\Jawahar\IdeaProjects\Multivendor_E_Commerce"
$java = "C:\Program Files\Java\jdk-21\bin\java.exe"
Set-Location $baseDir

if (!(Test-Path "$baseDir\logs")) {
    New-Item -ItemType Directory -Path "$baseDir\logs" | Out-Null
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Starting Multi-Vendor Full-Stack Ecosystem..." -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Check PostgreSQL
$client = New-Object System.Net.Sockets.TcpClient
$pgListening = $false
try {
    $client.Connect("127.0.0.1", 5432)
    $pgListening = $true
    $client.Close()
} catch {
    $pgListening = $false
}

if ($pgListening) {
    Write-Host "[1/8] PostgreSQL Database Engine is active on port 5432." -ForegroundColor Green
} else {
    Write-Host "[1/8] Starting PostgreSQL Database Engine..." -ForegroundColor Yellow
    Start-Process -FilePath "C:\Program Files\PostgreSQL\17\bin\postgres.exe" -ArgumentList "-D `"C:\Program Files\PostgreSQL\17\data`"" -RedirectStandardOutput "$baseDir\logs\postgres.log" -RedirectStandardError "$baseDir\logs\postgres-err.log"
    Start-Sleep -Seconds 3
}

# 2. Start Eureka Service Registry
Write-Host "[2/8] Starting Eureka Service Registry (:8761)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\service-registry\target\service-registry-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\registry.log" -RedirectStandardError "$baseDir\logs\registry-err.log"
Start-Sleep -Seconds 12

# 3. Start Core Business Services
Write-Host "[3/8] Starting User Service (:8081)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\user-service\target\user-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\user.log" -RedirectStandardError "$baseDir\logs\user-err.log"

Write-Host "[4/8] Starting Vendor Service (:8082)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\vendor-service\target\vendor-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\vendor.log" -RedirectStandardError "$baseDir\logs\vendor-err.log"

Write-Host "[5/8] Starting Product Catalog Service (:8083)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\product-catalog-service\target\product-catalog-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\product.log" -RedirectStandardError "$baseDir\logs\product-err.log"

Write-Host "[+] Starting Cart Service (:8085)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\cart-service\target\cart-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\cart.log" -RedirectStandardError "$baseDir\logs\cart-err.log"

Write-Host "[+] Starting Order Fulfilment Service (:8086)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\order-fulfilment-service\target\order-fulfilment-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\order.log" -RedirectStandardError "$baseDir\logs\order-err.log"

Write-Host "[+] Starting Payment Settlement Service (:8087)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\payment-settlement-service\target\payment-settlement-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\payment.log" -RedirectStandardError "$baseDir\logs\payment-err.log"

Write-Host "[+] Starting Seetu Service (:8089)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\seetu-service\target\seetu-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\seetu.log" -RedirectStandardError "$baseDir\logs\seetu-err.log"

Write-Host "[+] Starting Dispute Service (:8088)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\dispute-service\target\dispute-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\dispute.log" -RedirectStandardError "$baseDir\logs\dispute-err.log"

Start-Sleep -Seconds 8

# 4. Start API Gateway
Write-Host "[6/8] Starting Spring Cloud API Gateway (:8080)..." -ForegroundColor Yellow
Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\api-gateway\target\api-gateway-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir" -RedirectStandardOutput "$baseDir\logs\gateway.log" -RedirectStandardError "$baseDir\logs\gateway-err.log"

Start-Sleep -Seconds 6

# 5. Start Frontend (Next.js)
Write-Host "[7/8] Starting Next.js Storefront (:3000)..." -ForegroundColor Yellow
Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run dev" -WorkingDirectory "$baseDir\frontend" -RedirectStandardOutput "$baseDir\logs\frontend.log" -RedirectStandardError "$baseDir\logs\frontend-err.log"

Start-Sleep -Seconds 4

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "All Multi-Vendor Services and Frontend are Running!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Storefront (Web UI):     http://localhost:3000" -ForegroundColor Cyan
Write-Host "API Gateway:            http://localhost:8080" -ForegroundColor Cyan
Write-Host "Eureka Dashboard:       http://localhost:8761" -ForegroundColor Cyan
Write-Host "User Service:           http://localhost:8081" -ForegroundColor Cyan
Write-Host "Vendor Service:         http://localhost:8082" -ForegroundColor Cyan
Write-Host "Product Catalog:        http://localhost:8083" -ForegroundColor Cyan
Write-Host "Cart Service:           http://localhost:8085" -ForegroundColor Cyan
Write-Host "Order Fulfilment:       http://localhost:8086" -ForegroundColor Cyan
Write-Host "Payment Settlement:     http://localhost:8087" -ForegroundColor Cyan
Write-Host "Seetu Service:          http://localhost:8089" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Green
