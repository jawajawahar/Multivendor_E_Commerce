# Multi-Vendor E-Commerce Launcher Script
Write-Host "Starting Eureka Service Registry..." -ForegroundColor Cyan
$registry = Start-Process -FilePath "java" -ArgumentList "-jar", "service-registry/target/service-registry-1.0.0-SNAPSHOT.jar" -PassThru
Start-Sleep -Seconds 8

Write-Host "Starting Product Catalog Service..." -ForegroundColor Cyan
$product = Start-Process -FilePath "java" -ArgumentList "-jar", "product-catalog-service/target/product-catalog-service-1.0.0-SNAPSHOT.jar" -PassThru
Start-Sleep -Seconds 6

Write-Host "Starting Spring Cloud API Gateway..." -ForegroundColor Cyan
$gateway = Start-Process -FilePath "java" -ArgumentList "-jar", "api-gateway/target/api-gateway-1.0.0-SNAPSHOT.jar" -PassThru
Start-Sleep -Seconds 6

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Multi-Vendor Marketplace Microservices Started!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "1. Eureka Dashboard:       http://localhost:8761" -ForegroundColor Yellow
Write-Host "2. API Gateway Health:     http://localhost:8080/actuator/health" -ForegroundColor Yellow
Write-Host "3. Product Categories API: http://localhost:8083/api/v1/categories" -ForegroundColor Yellow
Write-Host "4. H2 Product Database:    http://localhost:8083/h2-console" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Green
