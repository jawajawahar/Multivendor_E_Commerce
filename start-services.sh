#!/bin/bash

BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mkdir -p "$BASE_DIR/logs"

echo "=========================================================="
echo "Starting Multi-Vendor Ecosystem on Azure Ubuntu Server..."
echo "=========================================================="

# 1. PostgreSQL check
if ! sudo docker ps | grep -q "marketplace-postgres"; then
    echo "[1/11] Starting PostgreSQL..."
    sudo docker compose up -d
    sleep 3
else
    echo "[1/11] PostgreSQL is running."
fi

JAVA_OPTS="-Xms128m -Xmx256m"

# 2. Eureka Service Registry (:8761)
echo "[2/11] Starting Eureka Service Registry (:8761)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/service-registry/target/service-registry-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/registry.log" 2>&1 &
echo $! > "$BASE_DIR/logs/registry.pid"
sleep 12

# 3. Microservices
echo "[3/11] Starting User Service (:8081)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/user-service/target/user-service-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/user.log" 2>&1 &
echo $! > "$BASE_DIR/logs/user.pid"

echo "[4/11] Starting Vendor Service (:8082)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/vendor-service/target/vendor-service-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/vendor.log" 2>&1 &
echo $! > "$BASE_DIR/logs/vendor.pid"

echo "[5/11] Starting Product Catalog Service (:8083)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/product-catalog-service/target/product-catalog-service-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/product.log" 2>&1 &
echo $! > "$BASE_DIR/logs/product.pid"

echo "[6/11] Starting Cart Service (:8085)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/cart-service/target/cart-service-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/cart.log" 2>&1 &
echo $! > "$BASE_DIR/logs/cart.pid"

echo "[7/11] Starting Order Fulfilment Service (:8086)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/order-fulfilment-service/target/order-fulfilment-service-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/order.log" 2>&1 &
echo $! > "$BASE_DIR/logs/order.pid"

echo "[8/11] Starting Payment Settlement Service (:8087)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/payment-settlement-service/target/payment-settlement-service-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/payment.log" 2>&1 &
echo $! > "$BASE_DIR/logs/payment.pid"

echo "[9/11] Starting Seetu Service (:8089)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/seetu-service/target/seetu-service-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/seetu.log" 2>&1 &
echo $! > "$BASE_DIR/logs/seetu.pid"

echo "[10/11] Starting Dispute Service (:8088)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/dispute-service/target/dispute-service-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/dispute.log" 2>&1 &
echo $! > "$BASE_DIR/logs/dispute.pid"

sleep 6

# 4. API Gateway (:8080)
echo "[11/11] Starting Spring Cloud API Gateway (:8080)..."
nohup java $JAVA_OPTS -jar "$BASE_DIR/api-gateway/target/api-gateway-1.0.0-SNAPSHOT.jar" > "$BASE_DIR/logs/gateway.log" 2>&1 &
echo $! > "$BASE_DIR/logs/gateway.pid"

sleep 5

# 5. Next.js Frontend (:3000)
echo "[+] Starting Next.js Production Server (:3000)..."
cd "$BASE_DIR/frontend"
nohup npm start > "$BASE_DIR/logs/frontend.log" 2>&1 &
echo $! > "$BASE_DIR/logs/frontend.pid"
cd "$BASE_DIR"

sleep 3

echo "=========================================================="
echo "🎉 ALL MICROSERVICES & NEXT.JS STOREFRONT ARE RUNNING!"
echo "=========================================================="
echo "Storefront URL: http://20.198.121.217"
echo "Eureka Dashboard: http://20.198.121.217:8761"
echo "API Gateway: http://20.198.121.217:8080"
echo "=========================================================="
