"use client";

import { useState } from "react";
import { 
  Check, 
  FileEdit, 
  Globe, 
  Image as ImageIcon, 
  Layout, 
  Plus, 
  Save, 
  Trash2 
} from "lucide-react";
import { PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  imageUrl: string;
  targetUrl: string;
  active: boolean;
}

interface StaticPageItem {
  slug: string;
  title: string;
  lastUpdated: string;
  published: boolean;
}

export default function AdminCmsPage() {
  const [tab, setTab] = useState<"BANNERS" | "PAGES" | "SEO">("BANNERS");
  const [saved, setSaved] = useState(false);

  const [banners, setBanners] = useState<HeroBanner[]>([
    {
      id: "BN1",
      title: "Festive Electronics & Smartphone Deals",
      subtitle: "Up to 58% off top verified merchant hardware with zero-cost express delivery.",
      tag: "TOP SELLER OFFER",
      imageUrl: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80",
      targetUrl: "/?category=1",
      active: true,
    },
    {
      id: "BN2",
      title: "Pro Audio & Studio Headphones",
      subtitle: "Discover high fidelity listening with verified brand warranties.",
      tag: "FLAGSHIP STORE",
      imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80",
      targetUrl: "/?category=7",
      active: true,
    }
  ]);

  const [pages, setPages] = useState<StaticPageItem[]>([
    { slug: "about", title: "About Hashnate Marketplace", lastUpdated: "2026-10-24", published: true },
    { slug: "terms", title: "Merchant & Customer Terms of Service", lastUpdated: "2026-11-01", published: true },
    { slug: "privacy", title: "Privacy Policy & Data Security", lastUpdated: "2026-10-15", published: true },
    { slug: "return-policy", title: "7-Day Replacement & Return Policy", lastUpdated: "2026-11-02", published: true },
    { slug: "faq", title: "Frequently Asked Questions (FAQ)", lastUpdated: "2026-10-29", published: true },
  ]);

  // SEO State
  const [metaTitle, setMetaTitle] = useState("Hashnate · Direct-to-Customer Multi-Vendor Marketplace");
  const [metaDescription, setMetaDescription] = useState("Shop directly from verified Indian merchants: smartphones, photography optics, electronics, and accessories with doorstep delivery.");

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <>
      <PageHeader
        title="CMS & Website Management"
        description="Curate homepage hero banners, edit static legal & policy pages, and manage marketplace search engine metadata (SEO)."
        actions={
          <button onClick={handleSave} className="btn btn-primary font-bold flex items-center gap-2">
            {saved ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            {saved ? "Changes Published!" : "Save CMS Updates"}
          </button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "BANNERS", label: "Homepage Hero Banners", count: banners.length },
          { id: "PAGES", label: "Static Content & Policies", count: pages.length },
          { id: "SEO", label: "SEO & Meta Settings" },
        ]}
      />

      {tab === "BANNERS" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {banners.map((b) => (
              <div key={b.id} className="card overflow-hidden border border-line space-y-3">
                <div className="aspect-[21/9] bg-tile relative overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.imageUrl} alt="" className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 text-[10px] font-extrabold uppercase bg-brand text-white px-2 py-0.5 rounded shadow-xs">
                    {b.tag}
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  <h4 className="font-bold text-ink text-base">{b.title}</h4>
                  <p className="text-xs text-ink-3 line-clamp-2">{b.subtitle}</p>
                  <p className="text-xs font-mono text-brand truncate pt-1">Target: {b.targetUrl}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "PAGES" && (
        <div className="card overflow-hidden">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3">
                <th className="py-3 px-4">Page Title</th>
                <th className="py-3 px-4">URL Slug</th>
                <th className="py-3 px-4">Last Updated</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pages.map((p) => (
                <tr key={p.slug} className="hover:bg-paper/40">
                  <td className="py-3.5 px-4 font-semibold text-ink">
                    {p.title}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-brand">
                    /{p.slug}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-ink-3">
                    {p.lastUpdated}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusMark tone={p.published ? "positive" : "neutral"}>
                      {p.published ? "Published" : "Draft"}
                    </StatusMark>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button className="btn btn-sm btn-secondary flex items-center gap-1 font-semibold ml-auto">
                      <FileEdit className="w-3.5 h-3.5" /> Edit Page
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "SEO" && (
        <div className="card p-6 max-w-2xl space-y-4">
          <div>
            <label className="label">Homepage Meta Title</label>
            <input
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              className="input font-semibold"
            />
            <p className="hint">Max 60 characters recommended for Google search engine results.</p>
          </div>

          <div>
            <label className="label">Meta Description</label>
            <textarea
              rows={3}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="input"
            />
            <p className="hint">Displayed in search snippets and social media previews.</p>
          </div>

          <div className="bg-tile/50 p-4 rounded-xl border border-line space-y-1">
            <span className="text-[11px] font-bold text-ink-3 uppercase block">Google Snippet Preview</span>
            <p className="text-base font-bold text-blue-700 hover:underline cursor-pointer truncate">{metaTitle}</p>
            <p className="text-xs text-emerald-800 font-mono">https://hashnate.com</p>
            <p className="text-xs text-ink-2 line-clamp-2">{metaDescription}</p>
          </div>
        </div>
      )}
    </>
  );
}
