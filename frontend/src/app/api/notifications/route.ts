import { NextRequest, NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  NotificationSeverity,
  NotificationTarget,
  PlatformNotification,
} from "@/lib/notifications";

const DATA_DIR = path.resolve(process.cwd(), "..", "data");
const NOTIF_FILE = path.join(DATA_DIR, "notifications.json");

async function readAll(): Promise<PlatformNotification[]> {
  try {
    const raw = await readFile(NOTIF_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAll(items: PlatformNotification[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(NOTIF_FILE, JSON.stringify(items, null, 2), "utf8");
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") || "all";
  const userId = searchParams.get("userId") ? Number(searchParams.get("userId")) : null;
  const vendorId = searchParams.get("vendorId") ? Number(searchParams.get("vendorId")) : null;
  const seetuMember = searchParams.get("seetu") === "1";

  const all = await readAll();
  let filtered = all;

  if (scope === "admin") {
    filtered = all.filter((n) => n.target === "TO_ADMIN");
  } else if (scope === "seller") {
    filtered = all.filter(
      (n) =>
        n.target === "ALL_SELLERS" ||
        (n.target === "SINGLE_SELLER" && vendorId !== null && n.targetId === vendorId)
    );
  } else if (scope === "buyer") {
    filtered = all.filter(
      (n) =>
        n.target === "ALL_BUYERS" ||
        (n.target === "SINGLE_BUYER" && userId !== null && n.targetId === userId) ||
        (seetuMember && n.target === "ALL_SEETU") ||
        (n.target === "SINGLE_SEETU" && userId !== null && n.targetId === userId)
    );
  }

  return NextResponse.json(
    { success: true, data: filtered },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const target = body.target as NotificationTarget;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!target || !title || !message) {
      return NextResponse.json(
        { success: false, error: "Target, title, and message are required." },
        { status: 400 }
      );
    }

    const severity: NotificationSeverity =
      body.severity === "WARNING" || body.severity === "URGENT" ? body.severity : "INFO";

    const item: PlatformNotification = {
      id: `ntf-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
      target,
      targetId: typeof body.targetId === "number" ? body.targetId : null,
      targetLabel: typeof body.targetLabel === "string" ? body.targetLabel.trim() : undefined,
      senderRole: body.senderRole === "SELLER" ? "SELLER" : "ADMIN",
      senderName:
        typeof body.senderName === "string" && body.senderName.trim()
          ? body.senderName.trim()
          : "Platform Admin",
      senderVendorId: typeof body.senderVendorId === "number" ? body.senderVendorId : null,
      title,
      message,
      severity,
      createdAt: new Date().toISOString(),
      readBy: [],
    };

    const all = await readAll();
    const next = [item, ...all].slice(0, 500);
    await writeAll(next);

    return NextResponse.json({ success: true, data: item }, { status: 201 });
  } catch (err) {
    console.error("Failed to create notification:", err);
    return NextResponse.json({ success: false, error: "Failed to save notification" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const readerKey = typeof body.readerKey === "string" ? body.readerKey.trim() : "";
    const id = typeof body.id === "string" ? body.id : null;
    const targetScope = typeof body.scope === "string" ? body.scope : null;

    if (!readerKey) {
      return NextResponse.json({ success: false, error: "readerKey is required" }, { status: 400 });
    }

    const all = await readAll();
    const updated = all.map((n) => {
      const matchesSingle = id !== null && n.id === id;
      const matchesAllAdmin = id === null && targetScope === "admin" && n.target === "TO_ADMIN";
      const matchesAllNonId = id === null && !targetScope;
      if (matchesSingle || matchesAllAdmin || matchesAllNonId) {
        if (!n.readBy.includes(readerKey)) {
          return { ...n, readBy: [...n.readBy, readerKey] };
        }
      }
      return n;
    });

    await writeAll(updated);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Failed to mark notification read:", err);
    return NextResponse.json({ success: false, error: "Failed to update notification" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ success: false, error: "id is required" }, { status: 400 });
  }
  const all = await readAll();
  const next = all.filter((n) => n.id !== id);
  await writeAll(next);
  return NextResponse.json({ success: true });
}
