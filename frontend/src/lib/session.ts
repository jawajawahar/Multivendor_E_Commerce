"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthResult } from "./types";

export type Role = "CUSTOMER" | "VENDOR" | "ADMIN";

export interface Session {
  userId: number;
  email: string;
  fullName: string;
  role: Role;
  vendorId?: number;
  token: string;
}

const KEY = "session";

export const HOME_FOR_ROLE: Record<Role, string> = {
  CUSTOMER: "/",
  VENDOR: "/vendor/dashboard",
  ADMIN: "/admin",
};

export const ROLE_NAME: Record<Role, string> = {
  CUSTOMER: "Shopper",
  VENDOR: "Seller",
  ADMIN: "Admin",
};

/** The backend issues fine-grained roles; the frontend has three spaces. */
export function roleFromBackend(roles: string[] = []): Role {
  if (roles.some((r) => r === "ROLE_ADMIN" || r === "ROLE_FINANCE" || r === "ROLE_SUPPORT_OPS")) return "ADMIN";
  if (roles.some((r) => r === "ROLE_VENDOR_OWNER" || r === "ROLE_VENDOR_STAFF")) return "VENDOR";
  return "CUSTOMER";
}

export function sessionFromAuth(auth: AuthResult): Session {
  return {
    userId: auth.userId,
    email: auth.email,
    fullName: auth.fullName,
    role: roleFromBackend(auth.roles),
    vendorId: auth.vendorId ?? undefined,
    token: auth.token,
  };
}

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as Session) : null;
    return s && s.userId && s.token ? s : null;
  } catch {
    return null;
  }
}

export function writeSession(session: Session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
    localStorage.setItem("jwt", session.token);
  } catch {}
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem("jwt");
  } catch {}
}

/** Gate a console area to one role; sends everyone else to sign-in. */
export function useRequireRole(role: Role, nextPath: string) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const s = readSession();
    if (!s || s.role !== role) {
      router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
      return;
    }
    setSession(s);
  }, [role, nextPath, router]);

  return session;
}
