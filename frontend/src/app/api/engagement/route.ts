import { NextRequest, NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { UserEngagement } from "@/lib/promotions";

const DATA_DIR = path.resolve(process.cwd(), "..", "data");
const ENGAGEMENT_FILE = path.join(DATA_DIR, "engagement.json");

async function readAll(): Promise<Record<string, UserEngagement>> {
  try {
    const raw = await readFile(ENGAGEMENT_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function GET() {
  const data = await readAll();
  return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const userId = Number(body.userId);
    const deltaSeconds = Math.min(120, Math.max(5, Number(body.seconds) || 30));
    if (!userId || Number.isNaN(userId)) {
      return NextResponse.json({ success: false }, { status: 400 });
    }

    const all = await readAll();
    const key = String(userId);
    const prev = all[key] ?? { userId, activeSeconds: 0, lastActiveAt: new Date().toISOString() };
    all[key] = {
      userId,
      activeSeconds: prev.activeSeconds + deltaSeconds,
      lastActiveAt: new Date().toISOString(),
    };

    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(ENGAGEMENT_FILE, JSON.stringify(all, null, 2), "utf8");
    return NextResponse.json({ success: true, data: all[key] });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
