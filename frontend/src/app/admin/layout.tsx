"use client";

import { 
  BarChart3, 
  Bell, 
  Coins, 
  FileText,
  Gavel,
  Gift,
  Landmark, 
  LayoutDashboard, 
  Megaphone, 
  Percent, 
  ShieldCheck, 
  ShoppingBag, 
  SlidersHorizontal, 
  Store, 
  Tag, 
  Truck, 
  Users 
} from "lucide-react";
import { ConsoleShell } from "@/components/console/ConsoleShell";
import { AdminProvider, useAdmin } from "@/lib/console-state";
import { isOpenDispute } from "@/lib/labels";

function Shell({ children }: { children: React.ReactNode }) {
  const { stores, pendingProducts, disputes, settlements, subOrders } = useAdmin();

  const pendingStoresCount = stores.filter((v) => v.status === "PENDING_APPROVAL").length;
  const pendingProductsCount = pendingProducts.length;
  const openDisputesCount = disputes.filter((d) => isOpenDispute(d.status)).length;
  const pendingPayoutsCount = settlements.filter(
    (s) => s.status === "STATEMENT_GENERATED" || s.status === "FINANCE_APPROVED"
  ).length;

  return (
    <ConsoleShell
      role="ADMIN"
      product="Super Admin"
      dark
      nav={[
        { href: "/admin", label: "Overview", icon: LayoutDashboard },
        { href: "/admin/vendors", label: "Sellers", icon: Store, count: pendingStoresCount },
        { href: "/admin/products", label: "Products", icon: Tag, count: pendingProductsCount },
        { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
        { href: "/admin/customers", label: "Customers", icon: Users },
        { href: "/admin/seetu", label: "Seetu", icon: Gift },
        { href: "/admin/finance", label: "Finance & Accounting", icon: Coins },
        { href: "/admin/settlements", label: "Seller Payouts", icon: Landmark, count: pendingPayoutsCount },
        { href: "/admin/commissions", label: "Commissions", icon: Percent },
        { href: "/admin/shipping", label: "Shipping & Logistics", icon: Truck },
        { href: "/admin/promotions", label: "Promotions & Marketing", icon: Megaphone },
        { href: "/admin/disputes", label: "Disputes & Reviews", icon: Gavel, count: openDisputesCount },
        { href: "/admin/cms", label: "CMS & Banners", icon: FileText },
        { href: "/admin/notifications", label: "Notifications & Alerts", icon: Bell },
        { href: "/admin/analytics", label: "Reports & Analytics", icon: BarChart3 },
        { href: "/admin/staff", label: "Staff & RBAC", icon: ShieldCheck },
        { href: "/admin/settings", label: "System Settings", icon: SlidersHorizontal },
      ]}
    >
      {children}
    </ConsoleShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <Shell>{children}</Shell>
    </AdminProvider>
  );
}
