"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Edit2, ExternalLink, Plus, Save, Trash2, Upload } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { CmsBanner, CmsData, CmsPage, DEFAULT_CMS_DATA } from "@/lib/cms";
import { Category } from "@/lib/types";
import { ActionError, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";

export default function AdminCmsPage() {
  const { stores } = useAdmin();
  const [tab, setTab] = useState<"BANNERS" | "PAGES" | "SEO">("BANNERS");
  const [cms, setCms] = useState<CmsData>(DEFAULT_CMS_DATA);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Banner editor modal
  const [editingBanner, setEditingBanner] = useState<CmsBanner | null>(null);
  const [isNewBanner, setIsNewBanner] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Policy page editor modal
  const [editingPage, setEditingPage] = useState<CmsPage | null>(null);

  const loadCms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cmsRes, cats] = await Promise.all([
        fetch("/api/cms", { cache: "no-store" }).then((r) => r.json()),
        api.categories().catch(() => []),
      ]);
      if (cmsRes?.data) setCms(cmsRes.data);
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCms();
  }, [loadCms]);

  const persistCms = async (nextCms: CmsData) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextCms),
      });
      const json = await res.json();
      if (!res.ok || !json?.data) throw new Error(json?.error || "Failed to save CMS");
      setCms(json.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const openNewBanner = () => {
    setIsNewBanner(true);
    setEditingBanner({
      id: `BN-${Date.now()}`,
      title: "",
      subtitle: "",
      tag: "",
      imageUrl: "",
      targetUrl: "/",
      active: true,
    });
  };

  const uploadBannerImage = async (file: File) => {
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("files", file);
      const res = await fetch("/api/uploads/products", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && Array.isArray(json.urls) && json.urls[0]) {
        setEditingBanner((prev) => (prev ? { ...prev, imageUrl: json.urls[0] } : prev));
      }
    } finally {
      setUploadingImg(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const saveBannerModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner || !editingBanner.imageUrl.trim()) return;
    const nextBanners = isNewBanner
      ? [editingBanner, ...cms.banners]
      : cms.banners.map((b) => (b.id === editingBanner.id ? editingBanner : b));
    const next = { ...cms, banners: nextBanners };
    setEditingBanner(null);
    await persistCms(next);
  };

  const toggleBannerActive = async (id: string) => {
    const next = {
      ...cms,
      banners: cms.banners.map((b) => (b.id === id ? { ...b, active: !b.active } : b)),
    };
    await persistCms(next);
  };

  const deleteBanner = async (id: string) => {
    const next = { ...cms, banners: cms.banners.filter((b) => b.id !== id) };
    await persistCms(next);
  };

  const savePageModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPage) return;
    const updatedPage: CmsPage = {
      ...editingPage,
      lastUpdated: new Date().toISOString().slice(0, 10),
    };
    const next = {
      ...cms,
      pages: cms.pages.map((p) => (p.slug === updatedPage.slug ? updatedPage : p)),
    };
    setEditingPage(null);
    await persistCms(next);
  };

  const togglePagePublished = async (slug: string) => {
    const next = {
      ...cms,
      pages: cms.pages.map((p) => (p.slug === slug ? { ...p, published: !p.published } : p)),
    };
    await persistCms(next);
  };

  return (
    <>
      <PageHeader
        title="CMS & Banners"
        actions={
          <div className="flex items-center gap-2">
            {tab === "BANNERS" && (
              <button
                type="button"
                onClick={openNewBanner}
                className="btn btn-secondary font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Banner</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => persistCms(cms)}
              disabled={saving || loading}
              className="btn btn-primary font-semibold flex items-center gap-2"
            >
              {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{saving ? "Saving…" : saved ? "Published" : "Save CMS Updates"}</span>
            </button>
          </div>
        }
      />

      {/* Clean underline tabs */}
      <div className="flex gap-1 border-b border-[#DCE6F5] mb-6">
        <button
          type="button"
          onClick={() => setTab("BANNERS")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "BANNERS"
              ? "border-[#1B6CF2] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#0D2459]"
          }`}
        >
          Homepage Banners ({cms.banners.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("PAGES")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "PAGES"
              ? "border-[#1B6CF2] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#0D2459]"
          }`}
        >
          Policy &amp; Info Pages ({cms.pages.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("SEO")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "SEO"
              ? "border-[#1B6CF2] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#0D2459]"
          }`}
        >
          SEO &amp; Metadata
        </button>
      </div>

      <div className="mb-4">
        <ActionError message={error} />
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#DCE6F5] bg-white p-10 text-center text-sm text-[#64748B]">
          Loading CMS configuration…
        </div>
      ) : tab === "BANNERS" ? (
        cms.banners.length === 0 ? (
          <div className="rounded-xl border border-[#DCE6F5] bg-white p-12 text-center">
            <p className="text-sm font-semibold text-[#0D2459]">No promotional homepage banners yet</p>
            <p className="text-xs text-[#64748B] mt-1">
              Add a banner to promote a category, featured seller store, or Seetu scheme on the live homepage.
            </p>
            <button type="button" onClick={openNewBanner} className="btn btn-primary text-xs mt-4">
              Add Homepage Banner
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {cms.banners.map((b) => (
              <div key={b.id} className="rounded-xl border border-[#DCE6F5] bg-white overflow-hidden">
                <div className="aspect-[21/9] bg-tile relative overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={b.imageUrl}
                    alt={b.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${b.active ? "" : "opacity-45"}`}
                  />
                  {b.tag && (
                    <span className="absolute top-2.5 left-2.5 text-[10px] font-bold uppercase bg-[#1B6CF2] text-white px-2 py-0.5 rounded">
                      {b.tag}
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-[#0D2459] text-sm">{b.title || "Image-only Banner"}</h4>
                      {b.subtitle && <p className="text-xs text-[#64748B] mt-0.5">{b.subtitle}</p>}
                    </div>
                    <span className={`text-xs font-bold shrink-0 ${b.active ? "text-emerald-700" : "text-[#94A3B8]"}`}>
                      {b.active ? "Active" : "Hidden"}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[#1B6CF2] truncate">Target: {b.targetUrl}</p>
                  <div className="pt-2 border-t border-[#EEF3FA] flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => toggleBannerActive(b.id)}
                      className="btn btn-sm btn-secondary text-xs"
                    >
                      {b.active ? "Hide" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewBanner(false);
                        setEditingBanner(b);
                      }}
                      className="btn btn-sm btn-secondary text-xs inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBanner(b.id)}
                      className="btn btn-sm btn-danger text-xs inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === "PAGES" ? (
        <div className="rounded-xl border border-[#DCE6F5] bg-white overflow-x-auto">
          <table className="data-table w-full">
            <thead>
              <tr>
                <th className="w-[30%]">Page Title</th>
                <th className="w-[18%]">Public URL</th>
                <th className="w-[16%]">Last Updated</th>
                <th className="w-[14%]">Visibility</th>
                <th className="w-[22%] text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3FA]">
              {cms.pages.map((p) => (
                <tr key={p.slug}>
                  <td className="py-3.5 font-semibold text-[#0D2459] text-sm">{p.title}</td>
                  <td className="py-3.5 font-mono text-xs text-[#64748B]">/info/{p.slug}</td>
                  <td className="py-3.5 text-xs text-[#64748B]">{p.lastUpdated}</td>
                  <td className="py-3.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => togglePagePublished(p.slug)}
                      className={p.published ? "text-emerald-700 hover:underline" : "text-[#94A3B8] hover:underline"}
                    >
                      {p.published ? "Published" : "Draft"}
                    </button>
                  </td>
                  <td className="py-3.5 text-right pr-6 whitespace-nowrap space-x-2">
                    <Link
                      href={`/info/${p.slug}`}
                      target="_blank"
                      className="btn btn-sm btn-secondary text-xs inline-flex items-center gap-1"
                    >
                      <span>View</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setEditingPage(p)}
                      className="btn btn-sm btn-primary text-xs inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit Content</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr] items-start">
          <div className="pt-1">
            <h3 className="text-sm font-bold text-[#0D2459]">Search Engine Metadata</h3>
            <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
              Default title and description used for search engines and social previews.
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE6F5] bg-white p-6 space-y-4">
            <div>
              <label className="label">SEO Page Title</label>
              <input
                value={cms.seoTitle}
                onChange={(e) => setCms({ ...cms, seoTitle: e.target.value })}
                className="input font-medium"
              />
            </div>
            <div>
              <label className="label">Meta Description</label>
              <textarea
                rows={4}
                value={cms.seoDescription}
                onChange={(e) => setCms({ ...cms, seoDescription: e.target.value })}
                className="input !h-auto min-h-[110px] py-3 !rounded-xl resize-y"
              />
            </div>
          </div>
        </div>
      )}

      {/* Banner Add/Edit Modal */}
      {editingBanner && (
        <Dialog
          open={!!editingBanner}
          onClose={() => setEditingBanner(null)}
          width="md"
          title={isNewBanner ? "Add Homepage Banner" : "Edit Homepage Banner"}
          footer={
            <>
              <button type="button" onClick={() => setEditingBanner(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" form="banner-form" disabled={saving} className="btn btn-primary">
                {saving ? "Saving…" : "Save Banner"}
              </button>
            </>
          }
        >
          <form id="banner-form" onSubmit={saveBannerModal} className="space-y-4">
            <div>
              <label className="label">Banner Title (Optional)</label>
              <input
                value={editingBanner.title}
                onChange={(e) => setEditingBanner({ ...editingBanner, title: e.target.value })}
                placeholder="Leave blank for Photoshop / image-only banners"
                className="input"
              />
            </div>
            <div>
              <label className="label">Subtitle (Optional)</label>
              <input
                value={editingBanner.subtitle}
                onChange={(e) => setEditingBanner({ ...editingBanner, subtitle: e.target.value })}
                placeholder="Short promotional line"
                className="input"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Badge Label (Optional)</label>
                <input
                  value={editingBanner.tag}
                  onChange={(e) => setEditingBanner({ ...editingBanner, tag: e.target.value })}
                  placeholder="e.g. FEATURED"
                  className="input"
                />
              </div>
              <div>
                <label className="label">Click Destination</label>
                <select
                  value={editingBanner.targetUrl}
                  onChange={(e) => setEditingBanner({ ...editingBanner, targetUrl: e.target.value })}
                  className="input"
                >
                  <option value="/">All Products (/)</option>
                  <option value="/seetu">Seetu Schemes (/seetu)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={`/?category=${c.id}`}>
                      Category: {c.name}
                    </option>
                  ))}
                  {stores
                    .filter((s) => s.status === "ACTIVE")
                    .map((s) => (
                      <option key={s.id} value={`/?store=${s.id}`}>
                        Store: {s.storeName}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Banner Image (Upload or Paste URL)</label>
              <div className="flex gap-2">
                <input
                  required
                  value={editingBanner.imageUrl}
                  onChange={(e) => setEditingBanner({ ...editingBanner, imageUrl: e.target.value })}
                  placeholder="/api/uploads/products/... or https://..."
                  className="input flex-1"
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && uploadBannerImage(e.target.files[0])}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadingImg}
                  className="btn btn-secondary text-xs shrink-0 inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImg ? "Uploading…" : "Upload"}</span>
                </button>
              </div>
            </div>
          </form>
        </Dialog>
      )}

      {/* Policy Page Editor Modal */}
      {editingPage && (
        <Dialog
          open={!!editingPage}
          onClose={() => setEditingPage(null)}
          width="lg"
          title={`Edit ${editingPage.title}`}
          description={`Live URL: /info/${editingPage.slug}`}
          footer={
            <>
              <button type="button" onClick={() => setEditingPage(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" form="policy-form" disabled={saving} className="btn btn-primary">
                {saving ? "Publishing…" : "Save & Publish"}
              </button>
            </>
          }
        >
          <form id="policy-form" onSubmit={savePageModal} className="space-y-4">
            <div>
              <label className="label">Page Title</label>
              <input
                required
                value={editingPage.title}
                onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Page Content</label>
              <textarea
                required
                rows={10}
                value={editingPage.content}
                onChange={(e) => setEditingPage({ ...editingPage, content: e.target.value })}
                className="input !h-auto min-h-[220px] py-3 !rounded-xl resize-y"
              />
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
