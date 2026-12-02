import { NextRequest, NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.resolve(process.cwd(), "..", "data");
const WALLET_FILE = path.join(DATA_DIR, "wallets.json");

export interface WalletTransaction {
  id: string;
  type: "CREDIT" | "DEBIT";
  amount: number;
  title: string;
  reference?: string;
  createdAt: string;
}

interface WalletAccount {
  balance: number;
  transactions: WalletTransaction[];
}

type WalletsMap = Record<string, WalletAccount>;

async function readWallets(): Promise<WalletsMap> {
  try {
    const raw = await readFile(WALLET_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeWallets(map: WalletsMap): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(WALLET_FILE, JSON.stringify(map, null, 2), "utf8");
}

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }
  const map = await readWallets();
  const account = map[String(userId)] ?? { balance: 0, transactions: [] };
  return NextResponse.json({ data: account });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const userId = body?.userId;
    const action = String(body?.action || "").toUpperCase();
    const amount = Number(body?.amount);
    const title = String(body?.title || (action === "DEBIT" ? "Order payment" : "Wallet top-up")).trim();
    const reference = body?.reference ? String(body.reference) : undefined;

    if (!userId || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Valid userId and positive amount are required" }, { status: 400 });
    }

    const map = await readWallets();
    const key = String(userId);
    const current: WalletAccount = map[key] ?? { balance: 0, transactions: [] };

    if (action === "DEBIT") {
      if (current.balance < amount) {
        return NextResponse.json({ error: "Insufficient wallet balance" }, { status: 400 });
      }
      const tx: WalletTransaction = {
        id: `tx_${crypto.randomUUID().slice(0, 8)}`,
        type: "DEBIT",
        amount: Math.round(amount * 100) / 100,
        title,
        reference,
        createdAt: new Date().toISOString(),
      };
      const updated: WalletAccount = {
        balance: Math.round((current.balance - amount) * 100) / 100,
        transactions: [tx, ...current.transactions].slice(0, 100),
      };
      map[key] = updated;
      await writeWallets(map);
      return NextResponse.json({ data: updated });
    }

    if (action === "TOPUP" || action === "CREDIT") {
      const tx: WalletTransaction = {
        id: `tx_${crypto.randomUUID().slice(0, 8)}`,
        type: "CREDIT",
        amount: Math.round(amount * 100) / 100,
        title,
        reference,
        createdAt: new Date().toISOString(),
      };
      const updated: WalletAccount = {
        balance: Math.round((current.balance + amount) * 100) / 100,
        transactions: [tx, ...current.transactions].slice(0, 100),
      };
      map[key] = updated;
      await writeWallets(map);
      return NextResponse.json({ data: updated });
    }

    return NextResponse.json({ error: "Unsupported wallet action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
