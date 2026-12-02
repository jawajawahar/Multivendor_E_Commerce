import { NextRequest, NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/lib/platform-settings";

const DATA_DIR = path.resolve(process.cwd(), "..", "data");
const SETTINGS_FILE = path.join(DATA_DIR, "platform-settings.json");

async function readSettings(): Promise<PlatformSettings> {
  try {
    const raw = await readFile(SETTINGS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<PlatformSettings>;
    return { ...DEFAULT_PLATFORM_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_PLATFORM_SETTINGS };
  }
}

export async function GET() {
  const settings = await readSettings();
  return NextResponse.json(
    { success: true, data: settings },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<PlatformSettings>;
    const current = await readSettings();

    const next: PlatformSettings = {
      ...current,
      marketplaceName:
        typeof body.marketplaceName === "string" && body.marketplaceName.trim()
          ? body.marketplaceName.trim()
          : current.marketplaceName,
      supportEmail:
        typeof body.supportEmail === "string" && body.supportEmail.trim()
          ? body.supportEmail.trim()
          : current.supportEmail,
      supportPhone:
        typeof body.supportPhone === "string"
          ? body.supportPhone.trim()
          : current.supportPhone,
      storeTagline:
        typeof body.storeTagline === "string"
          ? body.storeTagline.trim()
          : current.storeTagline,
      maintenanceMode:
        typeof body.maintenanceMode === "boolean" ? body.maintenanceMode : current.maintenanceMode,
      maintenanceMessage:
        typeof body.maintenanceMessage === "string"
          ? body.maintenanceMessage.trim()
          : current.maintenanceMessage,

      enableCod: typeof body.enableCod === "boolean" ? body.enableCod : current.enableCod,
      enableCard: typeof body.enableCard === "boolean" ? body.enableCard : current.enableCard,
      enableBankTransfer:
        typeof body.enableBankTransfer === "boolean"
          ? body.enableBankTransfer
          : current.enableBankTransfer,
      enableUpi: typeof body.enableUpi === "boolean" ? body.enableUpi : current.enableUpi,

      defaultCommissionPercent:
        typeof body.defaultCommissionPercent === "number" && !Number.isNaN(body.defaultCommissionPercent)
          ? Math.max(0, Math.min(100, body.defaultCommissionPercent))
          : current.defaultCommissionPercent,
      taxLabel:
        typeof body.taxLabel === "string" && body.taxLabel.trim()
          ? body.taxLabel.trim()
          : current.taxLabel,
      taxRatePercent:
        typeof body.taxRatePercent === "number" && !Number.isNaN(body.taxRatePercent)
          ? Math.max(0, Math.min(100, body.taxRatePercent))
          : current.taxRatePercent,
      pricesIncludeTax:
        typeof body.pricesIncludeTax === "boolean"
          ? body.pricesIncludeTax
          : current.pricesIncludeTax,
      minOrderAmount:
        typeof body.minOrderAmount === "number" && !Number.isNaN(body.minOrderAmount)
          ? Math.max(0, body.minOrderAmount)
          : current.minOrderAmount,
      allowNewSellerApplications:
        typeof body.allowNewSellerApplications === "boolean"
          ? body.allowNewSellerApplications
          : current.allowNewSellerApplications,

      sessionTimeoutMinutes:
        typeof body.sessionTimeoutMinutes === "number" && !Number.isNaN(body.sessionTimeoutMinutes)
          ? Math.max(5, Math.min(1440, body.sessionTimeoutMinutes))
          : current.sessionTimeoutMinutes,
      requireStrongPasswords:
        typeof body.requireStrongPasswords === "boolean"
          ? body.requireStrongPasswords
          : current.requireStrongPasswords,

      updatedAt: new Date().toISOString(),
    };

    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(SETTINGS_FILE, JSON.stringify(next, null, 2), "utf8");

    return NextResponse.json({ success: true, data: next });
  } catch (err) {
    console.error("Failed to save platform settings:", err);
    return NextResponse.json({ success: false, error: "Failed to save settings" }, { status: 500 });
  }
}
