"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Palmtree,
  Save,
  ShieldCheck,
  Store,
  Upload,
} from "lucide-react";
import { useSeller } from "@/lib/console-state";
import { LoadState, PageHeader } from "@/components/console/ConsoleShell";

interface StoreProfileData {
  storeName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  bannerUrl: string;
  supportEmail: string;
  supportPhone: string;
  warehouseAddress: string;
  returnPolicy: string;
  shippingPolicy: string;
  warrantyPolicy: string;
  vacationMode: boolean;
}

export default function StoreProfilePage() {
  const { store, loading, error, reload } = useSeller();
  const [profile, setProfile] = useState<StoreProfileData>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vendor_store_profile");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return {
      storeName: store?.storeName || "ProLens Studio",
      tagline: "Professional Cinema Optics & Mirrorless Gear",
      description: store?.description || "Specialist seller of 4K cinema cameras, lenses, vlogging rigs, and sound equipment.",
      logoUrl: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=300&q=80",
      bannerUrl: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=1200&q=80",
      supportEmail: "support@prolens.hashnate.com",
      supportPhone: "+91 98400 12345",
      warehouseAddress: "Plot 42, Electronics Hub, Guindy Industrial Estate, Chennai, Tamil Nadu 600032",
      returnPolicy: "7 Days Hassle-Free Replacement for manufacturing defects or damaged in transit items.",
      shippingPolicy: "Orders placed before 2 PM are dispatched the same day via Blue Dart Express with trackable AWB.",
      warrantyPolicy: "1 Year Official Brand Warranty on all cameras and electronic equipment.",
      vacationMode: false,
    };
  });

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (store && !profile.storeName) {
      setProfile((prev) => ({
        ...prev,
        storeName: store.storeName,
        description: store.description || prev.description,
      }));
    }
  }, [store]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    if (typeof window !== "undefined") {
      localStorage.setItem("vendor_store_profile", JSON.stringify(profile));
    }
    setTimeout(() => {
      setSaving(false);
      setSuccessMsg("Store profile and policies updated successfully!");
      setTimeout(() => setSuccessMsg(null), 3000);
    }, 400);
  };

  return (
    <>
      <PageHeader
        title="Store Profile, Branding & Policies"
        description="Customize how your brand appears to shoppers on Hashnate, upload store logos & banners, configure buyer policies, or toggle vacation mode."
        actions={
          <button form="store-profile-form" type="submit" disabled={saving} className="btn btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving…" : "Save Changes"}</span>
          </button>
        }
      />

      {successMsg && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-3 font-semibold text-positive flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      <LoadState loading={loading} error={error} onRetry={reload}>
        {/* Vacation Mode Banner */}
        <div className="card p-5 border border-line mb-8 bg-paper/40 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${profile.vacationMode ? "bg-warning text-white" : "bg-paper border border-line text-ink-3"}`}>
              <Palmtree className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-ink">Vacation / Away Mode</p>
              <p className="text-xs text-ink-3">
                {profile.vacationMode
                  ? "Your products are temporarily paused from the shop while you take time off."
                  : "Your store is currently active and receiving shopper orders normally."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setProfile((p) => ({ ...p, vacationMode: !p.vacationMode }))}
            className={`btn btn-sm font-bold ${profile.vacationMode ? "btn-danger" : "btn-secondary"}`}
          >
            {profile.vacationMode ? "Disable Vacation Mode" : "Turn on Vacation Mode"}
          </button>
        </div>

        <form id="store-profile-form" onSubmit={handleSave} className="space-y-8">
          {/* Visual Branding Section */}
          <div className="card p-6 border border-line">
            <h2 className="text-base font-bold text-ink mb-4 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-brand" /> Store Visual Branding
            </h2>

            {/* Banner Preview */}
            <div className="mb-6">
              <label className="label">Store Banner Image URL (1200 × 300 recommended)</label>
              <input
                type="url"
                value={profile.bannerUrl}
                onChange={(e) => setProfile({ ...profile, bannerUrl: e.target.value })}
                className="input mb-3"
              />
              <div className="w-full h-40 sm:h-48 rounded-xl bg-tile border border-line overflow-hidden relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={profile.bannerUrl} alt="Store Banner Preview" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-5 text-white">
                  <div>
                    <h3 className="text-xl font-display font-extrabold">{profile.storeName || "Your Store"}</h3>
                    <p className="text-xs text-white/80">{profile.tagline}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Logo Preview */}
            <div className="grid gap-4 sm:grid-cols-[100px_1fr] items-center">
              <div className="w-20 h-20 rounded-xl bg-tile border border-line overflow-hidden shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={profile.logoUrl} alt="Store Logo Preview" className="w-full h-full object-cover" />
              </div>
              <div>
                <label className="label">Store Logo URL (Square 1:1)</label>
                <input
                  type="url"
                  value={profile.logoUrl}
                  onChange={(e) => setProfile({ ...profile, logoUrl: e.target.value })}
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Business & Store Details */}
          <div className="card p-6 border border-line">
            <h2 className="text-base font-bold text-ink mb-4 flex items-center gap-2">
              <Store className="w-4 h-4 text-brand" /> Business & Contact Details
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Store Display Name</label>
                <input
                  type="text"
                  required
                  value={profile.storeName}
                  onChange={(e) => setProfile({ ...profile, storeName: e.target.value })}
                  className="input font-semibold"
                />
              </div>
              <div>
                <label className="label">Store Headline / Tagline</label>
                <input
                  type="text"
                  value={profile.tagline}
                  onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                  className="input"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">About Your Store / Description</label>
                <textarea
                  rows={3}
                  value={profile.description}
                  onChange={(e) => setProfile({ ...profile, description: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Customer Support Email</label>
                <input
                  type="email"
                  value={profile.supportEmail}
                  onChange={(e) => setProfile({ ...profile, supportEmail: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Customer Support Phone</label>
                <input
                  type="tel"
                  value={profile.supportPhone}
                  onChange={(e) => setProfile({ ...profile, supportPhone: e.target.value })}
                  className="input"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Dispatch Warehouse Address</label>
                <input
                  type="text"
                  value={profile.warehouseAddress}
                  onChange={(e) => setProfile({ ...profile, warehouseAddress: e.target.value })}
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Customer Policies */}
          <div className="card p-6 border border-line">
            <h2 className="text-base font-bold text-ink mb-4 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand" /> Buyer Protection & Store Policies
            </h2>

            <div className="space-y-4">
              <div>
                <label className="label">Return & Refund Policy</label>
                <textarea
                  rows={2}
                  value={profile.returnPolicy}
                  onChange={(e) => setProfile({ ...profile, returnPolicy: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Shipping & Dispatch Commitment</label>
                <textarea
                  rows={2}
                  value={profile.shippingPolicy}
                  onChange={(e) => setProfile({ ...profile, shippingPolicy: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Warranty & Guarantee Terms</label>
                <textarea
                  rows={2}
                  value={profile.warrantyPolicy}
                  onChange={(e) => setProfile({ ...profile, warrantyPolicy: e.target.value })}
                  className="input"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn btn-primary btn-lg font-bold">
              <Save className="w-4 h-4 mr-2" />
              <span>{saving ? "Saving…" : "Save Store Profile"}</span>
            </button>
          </div>
        </form>
      </LoadState>
    </>
  );
}

