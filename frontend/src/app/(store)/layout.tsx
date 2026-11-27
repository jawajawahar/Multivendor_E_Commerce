import { Suspense } from "react";
import { StoreProvider } from "@/lib/store-context";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import { CartDrawer } from "@/components/store/CartDrawer";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <div className="min-h-screen flex flex-col">
        <Suspense fallback={<div className="h-16 bg-white border-b border-line" />}>
          <StoreHeader />
        </Suspense>
        <main className="flex-1">{children}</main>
        <StoreFooter />
      </div>
      <CartDrawer />
    </StoreProvider>
  );
}
