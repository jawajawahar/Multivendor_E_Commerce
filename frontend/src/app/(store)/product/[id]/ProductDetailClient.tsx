"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Info,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
  Star,
  User,
} from "lucide-react";
import { useStore } from "@/lib/store-context";
import { discountPercent, lkr } from "@/lib/format";
import { api, errorMessage } from "@/lib/api";
import { readSession } from "@/lib/session";
import { ProductCard } from "@/components/store/ProductCard";
import { QuantityStepper } from "@/components/store/CartDrawer";

// ─── Types ───────────────────────────────────────────────────────────────────

interface ReviewView {
  id: number;
  productId: number;
  userId: number;
  userName: string;
  rating: number;
  comment: string;
  verifiedPurchase?: boolean;
  createdAt: string;
}

interface ReviewEligibility {
  canReview: boolean;
  hasPurchased: boolean;
  alreadyReviewed: boolean;
  message: string;
}

interface PagedReviews {
  content: ReviewView[];
  totalElements: number;
  totalPages: number;
  number: number;
}

interface RatingSummary {
  average: number;
  totalCount: number;
  breakdown: Record<string, number>;
}

// ─── Star helpers ─────────────────────────────────────────────────────────────

function StarRow({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          style={{ width: size, height: size }}
          className={s <= Math.round(value) ? "fill-amber-400 text-amber-400" : "fill-none text-slate-300"}
          strokeWidth={1.5}
        />
      ))}
    </span>
  );
}

function ClickableStars({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <span className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onMouseEnter={() => setHover(s)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(s)}
          className="focus:outline-none transition-transform hover:scale-110"
          aria-label={`${s} star`}
        >
          <Star
            className={`w-7 h-7 transition-colors ${(hover || value) >= s ? "fill-amber-400 text-amber-400" : "fill-none text-slate-300 hover:text-amber-300"}`}
            strokeWidth={1.5}
          />
        </button>
      ))}
    </span>
  );
}

// ─── Review Submit Form (Verified Buyers Only) ────────────────────────────────

function ReviewForm({
  productId,
  onSubmitted,
}: {
  productId: number;
  onSubmitted: () => void;
}) {
  const session = readSession();
  const [eligibility, setEligibility] = useState<ReviewEligibility | null>(null);
  const [checking, setChecking] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const checkEligibility = useCallback(async () => {
    if (!session || session.role !== "CUSTOMER") return;
    setChecking(true);
    try {
      const res = await api.productReviewEligibility(productId, session.userId);
      setEligibility(res.data);
    } catch {
      // Fallback
    } finally {
      setChecking(false);
    }
  }, [productId, session]);

  useEffect(() => {
    checkEligibility();
  }, [checkEligibility]);

  // Not logged in: public viewers
  if (!session) {
    return (
      <div className="rounded-xl border border-line bg-tile/40 p-5 text-center space-y-2.5">
        <div className="w-10 h-10 rounded-full bg-brand-tint text-brand flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5" />
        </div>
        <p className="text-sm font-bold text-ink">Verified Buyers Only</p>
        <p className="text-xs text-ink-3 leading-relaxed">
          To ensure all reviews and ratings are authentic, only customers who purchased this product can submit a review.
        </p>
        <Link href="/login" className="btn btn-secondary btn-sm inline-flex mt-1">
          Sign in to leave a review
        </Link>
      </div>
    );
  }

  // Not a customer (e.g. vendor or admin)
  if (session.role !== "CUSTOMER") {
    return (
      <div className="rounded-xl border border-line bg-tile/40 p-4 text-xs text-ink-3 text-center">
        Reviews are exclusively submitted by verified customers who purchased this item.
      </div>
    );
  }

  // Checking eligibility
  if (checking) {
    return (
      <div className="rounded-xl border border-line bg-tile/40 p-5 text-center animate-pulse text-xs text-ink-3">
        Checking purchase verification…
      </div>
    );
  }

  // Already submitted
  if (done || eligibility?.alreadyReviewed) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center space-y-1">
        <p className="text-sm font-bold text-emerald-800 flex items-center justify-center gap-1.5">
          <Check className="w-4 h-4 text-emerald-600" /> Review Submitted
        </p>
        <p className="text-xs text-emerald-700">
          Thank you for sharing your feedback with fellow shoppers!
        </p>
      </div>
    );
  }

  // Logged-in customer who hasn't bought or delivered
  if (eligibility && !eligibility.canReview) {
    return (
      <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-5 text-center space-y-2">
        <ShieldCheck className="w-8 h-8 text-amber-600 mx-auto" />
        <p className="text-sm font-bold text-amber-900">Verified Purchase Required</p>
        <p className="text-xs text-amber-800 leading-relaxed max-w-xs mx-auto">
          {eligibility.message || "Only customers who purchased and received delivery of this product can write a rating and review."}
        </p>
      </div>
    );
  }

  // Verified Buyer form
  const submit = async () => {
    if (rating === 0) {
      setErr("Please select a star rating.");
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      await api.addReview(productId, {
        userId: session.userId,
        userName: session.fullName,
        rating,
        comment: comment.trim(),
      });
      setDone(true);
      onSubmitted();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-line bg-white p-5 space-y-4 shadow-xs">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <div>
          <p className="font-bold text-ink text-[15px]">Write a Review</p>
          <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 mt-0.5">
            <Check className="w-3.5 h-3.5" /> Verified Buyer
          </span>
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold text-ink-3 mb-1.5">Your Rating</p>
        <ClickableStars value={rating} onChange={setRating} />
      </div>
      <div>
        <label className="text-xs font-semibold text-ink-3 mb-1.5 block">Your Review (optional)</label>
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share details on product quality, durability, and your genuine experience…"
          className="w-full px-3.5 py-2.5 rounded-lg border border-line text-sm text-ink focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 resize-none transition-all"
        />
      </div>
      {err && <p className="text-xs text-negative font-medium">{err}</p>}
      <button
        onClick={submit}
        disabled={saving}
        className="btn btn-dark btn-sm flex items-center justify-center gap-2 w-full disabled:opacity-60"
      >
        <Send className="w-4 h-4" />
        {saving ? "Submitting…" : "Submit Review"}
      </button>
    </div>
  );
}

// ─── Single Review Card ───────────────────────────────────────────────────────

function ReviewCard({ review }: { review: ReviewView }) {
  const date = new Date(review.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const initials = review.userName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="border-b border-line last:border-0 py-5 flex gap-4">
      <div className="w-9 h-9 rounded-full bg-brand-tint text-brand flex items-center justify-center font-bold text-[13px] shrink-0">
        {initials || <User className="w-4 h-4" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-ink text-[14px]">{review.userName}</span>
            {review.verifiedPurchase && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                <Check className="w-3 h-3 text-emerald-600" />
                Verified Purchase
              </span>
            )}
          </div>
          <span className="text-xs text-ink-3 num">{date}</span>
        </div>
        <StarRow value={review.rating} size={14} />
        {review.comment && (
          <p className="mt-2 text-[14px] text-ink-2 leading-relaxed">{review.comment}</p>
        )}
      </div>
    </div>
  );
}

// ─── Rating Breakdown Bar ─────────────────────────────────────────────────────

function BreakdownBar({ star, count, total }: { star: number; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2 text-[13px]">
      <span className="w-4 text-right text-ink-3 num font-medium">{star}</span>
      <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" strokeWidth={0} />
      <div className="flex-1 h-2 rounded-full bg-tile overflow-hidden">
        <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-6 text-right text-ink-3 num font-medium">{count}</span>
    </div>
  );
}

// ─── Full Reviews Section ─────────────────────────────────────────────────────

function ReviewsSection({ productId }: { productId: number }) {
  const [summary, setSummary] = useState<RatingSummary | null>(null);
  const [paged, setPaged] = useState<PagedReviews | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (pg = 0) => {
    setLoading(true);
    try {
      const [sumRes, listRes] = await Promise.all([
        api.productReviewSummary(productId),
        api.productReviews(productId, pg, 5),
      ]);
      setSummary(sumRes.data);
      setPaged(listRes.data);
      setPage(pg);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    load(0);
  }, [load]);

  const handleSubmitted = () => load(0);

  return (
    <section className="mt-16 pt-10 border-t border-line">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
        <h2 className="t-section flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-brand" />
          Customer Ratings & Reviews
          {summary && summary.totalCount > 0 && (
            <span className="text-base font-normal text-ink-3 num">({summary.totalCount})</span>
          )}
        </h2>
        <span className="text-xs text-ink-3 flex items-center gap-1 bg-tile px-2.5 py-1 rounded-full border border-line">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          100% Verified Buyer Reviews
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
        {/* Left — summary + write review box */}
        <div className="space-y-6">
          {summary && summary.totalCount > 0 ? (
            <div className="card p-5 space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-5xl font-black text-ink num">{summary.average.toFixed(1)}</span>
                <div>
                  <StarRow value={summary.average} size={18} />
                  <p className="text-xs text-ink-3 mt-1 num">
                    Based on {summary.totalCount} verified review{summary.totalCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-line">
                {[5, 4, 3, 2, 1].map((s) => (
                  <BreakdownBar
                    key={s}
                    star={s}
                    count={summary.breakdown[String(s)] ?? 0}
                    total={summary.totalCount}
                  />
                ))}
              </div>
            </div>
          ) : (
            !loading && (
              <div className="card p-5 text-center">
                <Star className="w-10 h-10 text-amber-300 mx-auto mb-2" strokeWidth={1.5} />
                <p className="font-semibold text-ink">No reviews yet</p>
                <p className="text-xs text-ink-3 mt-1">Be the first verified buyer to review this product.</p>
              </div>
            )
          )}

          {/* Write review form (enforcing verified purchase) */}
          <ReviewForm productId={productId} onSubmitted={handleSubmitted} />
        </div>

        {/* Right — review list */}
        <div>
          {loading ? (
            <div className="space-y-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="border-b border-line pb-5 animate-pulse">
                  <div className="flex gap-4">
                    <div className="w-9 h-9 rounded-full bg-tile" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 bg-tile rounded w-32" />
                      <div className="h-3 bg-tile rounded w-24" />
                      <div className="h-3 bg-tile rounded w-full" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : paged && paged.content.length > 0 ? (
            <>
              <div>
                {paged.content.map((r) => (
                  <ReviewCard key={r.id} review={r} />
                ))}
              </div>

              {/* Pagination */}
              {paged.totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-line">
                  <button
                    onClick={() => load(page - 1)}
                    disabled={page === 0}
                    className="btn btn-secondary btn-sm flex items-center gap-1 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </button>
                  <span className="text-sm text-ink-3 num">
                    Page {page + 1} of {paged.totalPages}
                  </span>
                  <button
                    onClick={() => load(page + 1)}
                    disabled={page >= paged.totalPages - 1}
                    className="btn btn-secondary btn-sm flex items-center gap-1 disabled:opacity-40"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-sm text-ink-3 py-12 text-center border border-dashed border-line rounded-xl">
              <Info className="w-6 h-6 text-ink-4 mx-auto mb-2" />
              No customer reviews submitted yet for this product.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── Main Product Page ────────────────────────────────────────────────────────

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { products, loading, addToCart, openCart, isWishlisted, toggleWishlist } = useStore();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const product = products.find((p) => String(p.id) === id);

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-14 grid gap-10 lg:grid-cols-[1.15fr_1fr]" aria-busy="true">
        <div className="card aspect-[4/3] animate-pulse" />
        <div className="space-y-4">
          <div className="h-10 card animate-pulse" />
          <div className="h-40 card animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-24 text-center">
        <h1 className="t-page">This product isn&rsquo;t in the shop</h1>
        <p className="t-lead mt-3">It may be waiting for approval, or the seller may have hidden it.</p>
        <Link href="/" className="btn btn-dark btn-lg mt-6">Browse all products</Link>
      </div>
    );
  }

  const off = discountPercent(product.price, product.compareAtPrice);
  const fromStore = products.filter((p) => p.vendorId === product.vendorId && p.id !== product.id).slice(0, 4);

  const add = () => {
    addToCart(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-6 pb-20">
      <nav className="text-[14px] text-ink-3 mb-6" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink font-medium">Home</Link>
        <span className="mx-2">/</span>
        <Link href={`/?category=${product.categoryId}`} className="hover:text-ink font-medium">{product.categoryName}</Link>
      </nav>

      <div className="grid gap-8 lg:gap-14 lg:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col gap-3">
          {/* Main Hero Image */}
          <div className="bg-tile rounded-xl overflow-hidden aspect-[4/3] lg:aspect-auto lg:min-h-[520px] relative border border-line">
            {product.imageUrls && product.imageUrls[selectedIdx] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.imageUrls[selectedIdx]}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-contain p-3 transition-opacity duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-display text-4xl text-ink-3">
                {product.name.charAt(0)}
              </div>
            )}
          </div>

          {/* Thumbnail Gallery Row */}
          {product.imageUrls && product.imageUrls.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1 pt-1">
              {product.imageUrls.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`relative w-20 h-20 rounded-lg overflow-hidden border bg-tile shrink-0 transition-all ${idx === selectedIdx
                    ? "ring-2 ring-brand border-brand scale-102"
                    : "border-line opacity-75 hover:opacity-100 hover:border-line-strong"
                    }`}
                  aria-label={`View image ${idx + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-contain p-1" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:py-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href={`/store/${product.vendorId}`} className="text-[15px] text-brand hover:text-brand-ink hover:underline font-bold">
              Sold by {product.vendorName}
            </Link>
            {product.isOfficialStore && (
              <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                Official Store
              </span>
            )}
          </div>
          <h1 className="mt-2 font-display text-[30px] sm:text-[40px] font-extrabold leading-[1.05] tracking-[-0.035em]">{product.name}</h1>

          {product.rating !== undefined && (
            <div className="mt-3 flex items-center gap-2 text-ink-3">
              <StarRow value={product.rating} size={16} />
              <span className="font-bold text-ink num">{product.rating.toFixed(1)}</span>
              {product.reviewsCount ? <span className="num">· {product.reviewsCount.toLocaleString("en-US")} reviews</span> : null}
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-line num">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-[36px] font-bold tracking-[-0.02em]">{lkr(product.price)}</span>
              {off > 0 && (
                <>
                  <span className="text-[18px] text-ink-4 line-through">M.R.P: {lkr(product.compareAtPrice!)}</span>
                  <span className="text-[14px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    {off}% OFF
                  </span>
                </>
              )}
            </div>
            <p className="t-meta mt-1">Inclusive of all taxes</p>
          </div>

          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-3 mb-2">Description</h3>
            <p className="text-[15px] text-ink-2 leading-relaxed whitespace-pre-line">{product.description || "No description provided for this item."}</p>
          </div>

          <div className="mt-6 flex items-center gap-3 flex-wrap">
            <QuantityStepper
              value={qty}
              onChange={(n) => {
                const max = product.stock && product.stock > 0 ? product.stock : 99;
                setQty(Math.min(max, Math.max(1, n)));
              }}
            />
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className={`btn btn-secondary btn-sm flex items-center gap-1.5 ${
                isWishlisted(product.id) ? "border-rose-200 bg-rose-50 text-rose-700" : ""
              }`}
            >
              <Heart className={`w-4 h-4 ${isWishlisted(product.id) ? "fill-rose-600 text-rose-600" : ""}`} />
              {isWishlisted(product.id) ? "Saved" : "Save"}
            </button>
            {product.stock === 0 ? (
              <span className="text-[13px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded">
                Currently out of stock
              </span>
            ) : (
              product.stock !== undefined && product.stock <= 10 && <span className="text-[14px] font-bold text-warning">Only {product.stock} left</span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              onClick={add}
              disabled={product.stock === 0}
              className={`btn btn-lg disabled:opacity-50 disabled:cursor-not-allowed ${added ? "bg-positive text-white" : "btn-secondary"}`}
            >
              {product.stock === 0 ? (
                "Out of stock"
              ) : added ? (
                <>
                  <Check className="w-4 h-4" /> Added to bag
                </>
              ) : (
                "Add to bag"
              )}
            </button>
            <button
              disabled={product.stock === 0}
              onClick={() => {
                addToCart(product, qty);
                router.push("/checkout");
              }}
              className="btn btn-lg btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Buy now
            </button>
          </div>
          {added && (
            <button onClick={openCart} className="mt-3 link">View bag</button>
          )}
        </div>
      </div>

      {/* ── Verified Reviews Section ── */}
      <ReviewsSection productId={Number(id)} />

      {/* ── More from same store ── */}
      {fromStore.length > 0 && (
        <section className="mt-16 pt-10 border-t border-line">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="t-section">More from {product.vendorName}</h2>
            <Link href={`/?store=${product.vendorId}`} className="link">See all</Link>
          </div>
          <div className="grid gap-4 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {fromStore.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
