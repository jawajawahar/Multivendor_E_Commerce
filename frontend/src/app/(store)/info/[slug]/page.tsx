"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CmsPage } from "@/lib/cms";

export default function StoreInfoPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "about";
  const [page, setPage] = useState<CmsPage | null>(null);
  const [allPages, setAllPages] = useState<CmsPage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/cms", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const list: CmsPage[] = Array.isArray(j?.data?.pages) ? j.data.pages : [];
        const published = list.filter((p) => p.published);
        setAllPages(published);
        setPage(published.find((p) => p.slug === slug) ?? null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-3 hover:text-ink mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to shop</span>
      </Link>

      {loading ? (
        <div className="card p-10 text-center text-sm text-ink-3">Loading page…</div>
      ) : !page ? (
        <div className="card p-10 text-center">
          <h1 className="text-xl font-bold text-ink">Page not found</h1>
          <p className="text-sm text-ink-3 mt-2">This information page is either unpublished or does not exist.</p>
          <Link href="/" className="btn btn-primary text-xs mt-4">
            Return to Store
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-[220px_1fr] items-start">
          <aside className="card p-3 space-y-1">
            {allPages.map((p) => (
              <Link
                key={p.slug}
                href={`/info/${p.slug}`}
                className={`block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  p.slug === slug
                    ? "bg-brand-tint text-brand-ink font-semibold"
                    : "text-ink-2 hover:bg-paper hover:text-ink"
                }`}
              >
                {p.title}
              </Link>
            ))}
          </aside>

          <article className="card p-6 sm:p-8">
            <h1 className="text-2xl font-extrabold text-ink tracking-tight">{page.title}</h1>
            <p className="text-xs text-ink-3 mt-1 mb-6">Last updated: {page.lastUpdated}</p>
            <div className="text-[15px] text-ink-2 leading-relaxed whitespace-pre-line">
              {page.content}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
