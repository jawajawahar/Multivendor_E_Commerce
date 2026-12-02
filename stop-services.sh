#!/bin/bash

BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Stopping all services..."
if [ -d "$BASE_DIR/logs" ]; then
    for pidfile in "$BASE_DIR/logs"/*.pid; do
        if [ -f "$pidfile" ]; then
            PID=$(cat "$pidfile")
            echo "Stopping PID $PID ($(basename "$pidfile" .pid))..."
            kill "$PID" 2>/dev/null || true
            rm -f "$pidfile"
        fi
    done
fi

pkill -f 'service-registry' || true
pkill -f 'user-service' || true
pkill -f 'vendor-service' || true
pkill -f 'product-catalog-service' || true
pkill -f 'cart-service' || true
pkill -f 'order-fulfilment-service' || true
pkill -f 'payment-settlement-service' || true
pkill -f 'seetu-service' || true
pkill -f 'dispute-service' || true
pkill -f 'api-gateway' || true
pkill -f 'next-server' || true

echo "All services stopped."
