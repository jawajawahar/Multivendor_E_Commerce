@echo off
cd /d "%~dp0"
set JAVA_EXE=C:\Program Files\Java\jdk-21\bin\java.exe

echo ==========================================================
echo Starting Multivendor Marketplace Full-Stack Ecosystem...
echo ==========================================================

start "Eureka-Registry (8761)" cmd /k "title Eureka Registry :8761 && "%JAVA_EXE%" -jar service-registry\target\service-registry-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 8 > nul

start "User-Service (8081)" cmd /k "title User Service :8081 && "%JAVA_EXE%" -jar user-service\target\user-service-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 4 > nul

start "Vendor-Service (8082)" cmd /k "title Vendor Service :8082 && "%JAVA_EXE%" -jar vendor-service\target\vendor-service-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 4 > nul

start "Product-Catalog (8083)" cmd /k "title Product Catalog :8083 && "%JAVA_EXE%" -jar product-catalog-service\target\product-catalog-service-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 4 > nul

start "Cart-Service (8085)" cmd /k "title Cart Service :8085 && "%JAVA_EXE%" -jar cart-service\target\cart-service-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 4 > nul

start "Order-Fulfilment (8086)" cmd /k "title Order Fulfilment :8086 && "%JAVA_EXE%" -jar order-fulfilment-service\target\order-fulfilment-service-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 4 > nul

start "Payment-Settlement (8087)" cmd /k "title Payment Settlement :8087 && "%JAVA_EXE%" -jar payment-settlement-service\target\payment-settlement-service-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 4 > nul

start "Dispute-Service (8088)" cmd /k "title Dispute Service :8088 && "%JAVA_EXE%" -jar dispute-service\target\dispute-service-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 4 > nul

start "Seetu-Service (8089)" cmd /k "title Seetu Service :8089 && "%JAVA_EXE%" -jar seetu-service\target\seetu-service-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 4 > nul

start "API-Gateway (8080)" cmd /k "title API Gateway :8080 && "%JAVA_EXE%" -jar api-gateway\target\api-gateway-1.0.0-SNAPSHOT.jar"
ping 127.0.0.1 -n 5 > nul

start "Next.js Frontend (3000)" cmd /k "title Next.js Storefront :3000 && cd /d "%~dp0frontend" && npm.cmd run dev"

echo ==========================================================
echo Multi-Vendor Microservices & Frontend Launched!
echo ==========================================================
echo 1. Next.js Storefront:    http://localhost:3000
echo 2. API Gateway:           http://localhost:8080/actuator/health
echo 3. Eureka Dashboard:      http://localhost:8761
echo 4. Product Categories:    http://localhost:8080/api/v1/categories
echo 5. User Service:          http://localhost:8081/actuator/health
echo 6. Vendor Service:        http://localhost:8082/actuator/health
echo ==========================================================
