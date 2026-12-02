import { NextRequest, NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { PromoCoupon, PromotionsStore, SellerPromotion, UserEngagement } from "@/lib/promotions";

const DATA_DIR = path.resolve(process.cwd(), "..", "data");
const PROMO_FILE = path.join(DATA_DIR, "promotions.json");
const ENGAGEMENT_FILE = path.join(DATA_DIR, "engagement.json");

async function readPromos(): Promise<PromotionsStore> {
  try {
    const raw = await readFile(PROMO_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<PromotionsStore>;
    return {
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
      sellerPromotions: Array.isArray(parsed.sellerPromotions) ? parsed.sellerPromotions : [],
    };
  } catch {
    return { coupons: [], sellerPromotions: [] };
  }
}

async function writePromos(store: PromotionsStore): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(PROMO_FILE, JSON.stringify(store, null, 2), "utf8");
}

async function readEngagement(userId: number): Promise<number> {
  try {
    const raw = await readFile(ENGAGEMENT_FILE, "utf8");
    const parsed = JSON.parse(raw) as Record<string, UserEngagement>;
    const entry = parsed[String(userId)];
    return entry ? Math.floor(entry.activeSeconds / 60) : 0;
  } catch {
    return 0;
  }
}

export async function GET() {
  const store = await readPromos();
  return NextResponse.json({ success: true, data: store }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string;
    const store = await readPromos();

    if (action === "VALIDATE_COUPON") {
      const code = String(body.code || "").trim().toUpperCase();
      const orderTotal = Number(body.orderTotal) || 0;
      const userId = body.userId ? Number(body.userId) : null;
      const lifetimeSpend = Number(body.lifetimeSpend) || 0;
      const orderCount = Number(body.orderCount) || 0;

      const coupon = store.coupons.find((c) => c.code.toUpperCase() === code);
      if (!coupon) {
        return NextResponse.json({ success: false, error: "Invalid promo code." }, { status: 404 });
      }
      if (!coupon.active) {
        return NextResponse.json({ success: false, error: "This promo code is currently inactive." }, { status: 400 });
      }
      if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date(new Date().toISOString().slice(0, 10))) {
        return NextResponse.json({ success: false, error: "This promo code has expired." }, { status: 400 });
      }
      if (coupon.usedCount >= coupon.maxUses) {
        return NextResponse.json({ success: false, error: "This promo code has reached its redemption limit." }, { status: 400 });
      }
      if (orderTotal < coupon.minSpend) {
        return NextResponse.json(
          { success: false, error: `Minimum order of Rs. ${coupon.minSpend.toLocaleString()} required.` },
          { status: 400 }
        );
      }

      if (coupon.audienceRule === "TARGETED_USER" && coupon.targetUserId && userId !== coupon.targetUserId) {
        return NextResponse.json(
          { success: false, error: "This exclusive promo code is assigned to another customer." },
          { status: 403 }
        );
      }
      if (coupon.audienceRule === "HIGH_SPENDERS" && lifetimeSpend < (coupon.minLifetimeSpend || 0)) {
        return NextResponse.json(
          {
            success: false,
            error: `Requires Rs. ${(coupon.minLifetimeSpend || 0).toLocaleString()} lifetime spend.`,
          },
          { status: 403 }
        );
      }
      if (coupon.audienceRule === "FREQUENT_BUYERS" && orderCount < (coupon.minOrders || 1)) {
        return NextResponse.json(
          { success: false, error: `Requires at least ${coupon.minOrders || 1} previous orders.` },
          { status: 403 }
        );
      }
      if (coupon.audienceRule === "ENGAGED_SHOPPERS") {
        const mins = userId ? await readEngagement(userId) : 0;
        if (mins < (coupon.minMinutesSpent || 5)) {
          return NextResponse.json(
            { success: false, error: `Requires ${coupon.minMinutesSpent || 5}+ mins active store engagement.` },
            { status: 403 }
          );
        }
      }

      const discountAmount =
        coupon.discountType === "PERCENT"
          ? Math.round((orderTotal * coupon.discountValue) / 100)
          : Math.min(orderTotal, coupon.discountValue);

      return NextResponse.json({
        success: true,
        data: {
          code: coupon.code,
          discountAmount,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
        },
      });
    }

    if (action === "REDEEM_COUPON") {
      const code = String(body.code || "").trim().toUpperCase();
      store.coupons = store.coupons.map((c) =>
        c.code.toUpperCase() === code ? { ...c, usedCount: c.usedCount + 1 } : c
      );
      await writePromos(store);
      return NextResponse.json({ success: true });
    }

    if (action === "CREATE_SELLER_PROMO") {
      const promo: SellerPromotion = {
        id: `sp-${Date.now()}-${crypto.randomUUID().slice(0, 5)}`,
        vendorId: Number(body.vendorId),
        storeName: String(body.storeName || "Seller Store"),
        promoType: body.promoType === "COMMISSION_DISCOUNT" ? "COMMISSION_DISCOUNT" : "FEATURED_BADGE",
        title: String(body.title || "").trim(),
        note: String(body.note || "").trim(),
        badgeText: body.badgeText ? String(body.badgeText).trim() : "TOP SELLER",
        discountPercent: body.discountPercent ? Number(body.discountPercent) : undefined,
        active: true,
        createdAt: new Date().toISOString(),
      };
      if (!promo.vendorId || !promo.title) {
        return NextResponse.json({ success: false, error: "Seller and title are required." }, { status: 400 });
      }
      store.sellerPromotions = [promo, ...store.sellerPromotions];
      await writePromos(store);
      return NextResponse.json({ success: true, data: promo }, { status: 201 });
    }

    // Default: CREATE_COUPON
    const code = String(body.code || "").trim().toUpperCase();
    if (!code || !body.discountValue) {
      return NextResponse.json({ success: false, error: "Code and discount value are required." }, { status: 400 });
    }
    if (store.coupons.some((c) => c.code.toUpperCase() === code)) {
      return NextResponse.json({ success: false, error: `Promo code "${code}" already exists.` }, { status: 409 });
    }

    const coupon: PromoCoupon = {
      id: `cpn-${Date.now()}-${crypto.randomUUID().slice(0, 5)}`,
      code,
      discountType: body.discountType === "FLAT" ? "FLAT" : "PERCENT",
      discountValue: Math.max(1, Number(body.discountValue)),
      minSpend: Math.max(0, Number(body.minSpend) || 0),
      maxUses: Math.max(1, Number(body.maxUses) || 100),
      usedCount: 0,
      expiresAt: String(body.expiresAt || "2027-12-31"),
      active: true,
      audienceRule: body.audienceRule || "ALL_BUYERS",
      minLifetimeSpend: body.minLifetimeSpend ? Number(body.minLifetimeSpend) : undefined,
      minOrders: body.minOrders ? Number(body.minOrders) : undefined,
      minMinutesSpent: body.minMinutesSpent ? Number(body.minMinutesSpent) : undefined,
      targetUserId: body.targetUserId ? Number(body.targetUserId) : null,
      targetUserLabel: body.targetUserLabel ? String(body.targetUserLabel) : undefined,
      createdAt: new Date().toISOString(),
    };

    store.coupons = [coupon, ...store.coupons];
    await writePromos(store);
    return NextResponse.json({ success: true, data: coupon }, { status: 201 });
  } catch (err) {
    console.error("Promotions API error:", err);
    return NextResponse.json({ success: false, error: "Promotions operation failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const store = await readPromos();
    if (body.kind === "SELLER_PROMO") {
      store.sellerPromotions = store.sellerPromotions.map((p) =>
        p.id === body.id ? { ...p, active: !p.active } : p
      );
    } else {
      store.coupons = store.coupons.map((c) =>
        c.id === body.id ? { ...c, active: !c.active } : c
      );
    }
    await writePromos(store);
    return NextResponse.json({ success: true, data: store });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const kind = searchParams.get("kind");
  if (!id) return NextResponse.json({ success: false }, { status: 400 });

  const store = await readPromos();
  if (kind === "SELLER_PROMO") {
    store.sellerPromotions = store.sellerPromotions.filter((p) => p.id !== id);
  } else {
    store.coupons = store.coupons.filter((c) => c.id !== id);
  }
  await writePromos(store);
  return NextResponse.json({ success: true, data: store });
}
