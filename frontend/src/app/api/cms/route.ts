import { NextRequest, NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { CmsData, DEFAULT_CMS_DATA } from "@/lib/cms";

const DATA_DIR = path.resolve(process.cwd(), "..", "data");
const CMS_FILE = path.join(DATA_DIR, "cms.json");

async function readCmsData(): Promise<CmsData> {
  try {
    const raw = await readFile(CMS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<CmsData>;
    return {
      banners: Array.isArray(parsed.banners) ? parsed.banners : DEFAULT_CMS_DATA.banners,
      pages: Array.isArray(parsed.pages) && parsed.pages.length > 0 ? parsed.pages : DEFAULT_CMS_DATA.pages,
      seoTitle: typeof parsed.seoTitle === "string" && parsed.seoTitle.trim() ? parsed.seoTitle : DEFAULT_CMS_DATA.seoTitle,
      seoDescription:
        typeof parsed.seoDescription === "string" && parsed.seoDescription.trim()
          ? parsed.seoDescription
          : DEFAULT_CMS_DATA.seoDescription,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return DEFAULT_CMS_DATA;
  }
}

export async function GET() {
  const data = await readCmsData();
  return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<CmsData>;
    const current = await readCmsData();

    const next: CmsData = {
      banners: Array.isArray(body.banners) ? body.banners : current.banners,
      pages: Array.isArray(body.pages) ? body.pages : current.pages,
      seoTitle:
        typeof body.seoTitle === "string" && body.seoTitle.trim()
          ? body.seoTitle.trim()
          : current.seoTitle,
      seoDescription:
        typeof body.seoDescription === "string" && body.seoDescription.trim()
          ? body.seoDescription.trim()
          : current.seoDescription,
      updatedAt: new Date().toISOString(),
    };

    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(CMS_FILE, JSON.stringify(next, null, 2), "utf8");
    return NextResponse.json({ success: true, data: next });
  } catch (err) {
    console.error("Failed to save CMS data:", err);
    return NextResponse.json({ success: false, error: "Failed to save CMS updates" }, { status: 500 });
  }
}
