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
  UserCheck,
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

        { href: "/admin/vendors", label: "Sellers", icon: Store, count: pendingStoresCount, group: "Vendors & Catalog" },
        { href: "/admin/products", label: "Products", icon: Tag, count: pendingProductsCount, group: "Vendors & Catalog" },
        { href: "/admin/orders", label: "Orders", icon: ShoppingBag, group: "Vendors & Catalog" },

        { href: "/admin/users", label: "System Users", icon: Users, group: "User Management" },
        { href: "/admin/seetu-users", label: "Seetu Users", icon: UserCheck, group: "User Management" },
        { href: "/admin/staff", label: "Staff & RBAC", icon: ShieldCheck, group: "User Management" },

        { href: "/admin/seetu", label: "Seetu Schemes", icon: Gift, group: "Seetu Schemes" },

        { href: "/admin/finance", label: "Finance & Accounting", icon: Coins, group: "Finance & Logistics" },
        { href: "/admin/settlements", label: "Seller Payouts", icon: Landmark, count: pendingPayoutsCount, group: "Finance & Logistics" },
        { href: "/admin/commissions", label: "Commissions", icon: Percent, group: "Finance & Logistics" },
        { href: "/admin/shipping", label: "Shipping & Logistics", icon: Truck, group: "Finance & Logistics" },

        { href: "/admin/promotions", label: "Promotions & Marketing", icon: Megaphone, group: "Growth & Support" },
        { href: "/admin/disputes", label: "Disputes & Reviews", icon: Gavel, count: openDisputesCount, group: "Growth & Support" },
        { href: "/admin/cms", label: "CMS & Banners", icon: FileText, group: "Growth & Support" },
        { href: "/admin/notifications", label: "Notifications & Alerts", icon: Bell, group: "Growth & Support" },

        { href: "/admin/analytics", label: "Reports & Analytics", icon: BarChart3, group: "System & Settings" },
        { href: "/admin/settings", label: "System Settings", icon: SlidersHorizontal, group: "System & Settings" },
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
