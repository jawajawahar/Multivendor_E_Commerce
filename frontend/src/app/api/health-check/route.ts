import { NextResponse } from "next/server";
import net from "net";

interface ServiceDef {
  name: string;
  port: number;
  role: string;
  type: "http" | "tcp";
}

const SERVICES: ServiceDef[] = [
  { name: "Service Registry (Eureka)", port: 8761, role: "Service discovery", type: "http" },
  { name: "API Gateway", port: 8080, role: "Route proxy & JWT auth", type: "http" },
  { name: "User Service", port: 8081, role: "Auth, JWT tokens, buyer profiles", type: "http" },
  { name: "Vendor Service", port: 8082, role: "Merchant onboarding, KYC & email", type: "http" },
  { name: "Product Catalog Service", port: 8083, role: "Products, categories, reviews", type: "http" },
  { name: "Inventory Service", port: 8084, role: "Warehouse stock tracking", type: "http" },
  { name: "Cart Service", port: 8085, role: "Shopping cart state", type: "http" },
  { name: "Order & Fulfilment Service", port: 8086, role: "Orders, sub-orders & shipping", type: "http" },
  { name: "Payment & Settlement Service", port: 8087, role: "Payments & seller payouts", type: "http" },
  { name: "Dispute Service", port: 8088, role: "Order disputes & resolution", type: "http" },
  { name: "Seetu Service", port: 8089, role: "Rotating savings & installments", type: "http" },
  { name: "PostgreSQL Database", port: 5432, role: "Primary relational storage", type: "tcp" },
  { name: "Postfix Mail Server (SMTP)", port: 25, role: "Local MTA & Gmail TLS relay", type: "tcp" },
];

async function checkHttp(port: number): Promise<{ status: "UP" | "DOWN"; latencyMs: number }> {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1800);
  try {
    const url =
      port === 8761
        ? `http://127.0.0.1:${port}/actuator/health`
        : `http://127.0.0.1:${port}/actuator/health`;
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    const latencyMs = Date.now() - start;
    return { status: res.ok ? "UP" : "DOWN", latencyMs };
  } catch {
    return { status: "DOWN", latencyMs: Date.now() - start };
  } finally {
    clearTimeout(timer);
  }
}

function checkTcp(port: number): Promise<{ status: "UP" | "DOWN"; latencyMs: number }> {
  const start = Date.now();
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1500);
    socket.on("connect", () => {
      socket.destroy();
      resolve({ status: "UP", latencyMs: Date.now() - start });
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve({ status: "DOWN", latencyMs: Date.now() - start });
    });
    socket.on("error", () => {
      socket.destroy();
      resolve({ status: "DOWN", latencyMs: Date.now() - start });
    });
    socket.connect(port, "127.0.0.1");
  });
}

export async function GET() {
  const results = await Promise.all(
    SERVICES.map(async (svc) => {
      const probe = await checkTcp(svc.port);
      return {
        name: svc.name,
        endpoint: `127.0.0.1:${svc.port}`,
        role: svc.role,
        status: probe.status,
        latencyMs: probe.latencyMs,
      };
    })
  );

  return NextResponse.json(
    {
      success: true,
      checkedAt: new Date().toISOString(),
      services: results,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
