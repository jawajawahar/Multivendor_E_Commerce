"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Mail,
  MapPin,
  MessageSquare,
  Search,
  Star,
  User,
  Users,
} from "lucide-react";
import { useSeller } from "@/lib/console-state";
import { formatDate, lkr } from "@/lib/format";
import { LoadState, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";

interface CustomerRecord {
  id: string;
  name: string;
  location: string;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string;
}

interface CustomerReview {
  id: string;
  customerName: string;
  productName: string;
  rating: number;
  comment: string;
  date: string;
  sellerReply?: string;
}

const SAMPLE_REVIEWS: CustomerReview[] = [
  {
    id: "rev-1",
    customerName: "Rahul Sharma",
    productName: "Sony Alpha A7 IV Mirrorless Camera",
    rating: 5,
    comment: "Outstanding original product, securely bubble wrapped, fast delivery! Very satisfied.",
    date: "2 days ago",
    sellerReply: "Thank you Rahul! We ensure premium packaging for all high-end camera bodies.",
  },
  {
    id: "rev-2",
    customerName: "Priya Sundaram",
    productName: "4K Vlogging Camera with Flip Screen",
    rating: 4,
    comment: "Good video quality for YouTube. Audio mic input works as expected. Fast shipping.",
    date: "1 week ago",
  },
  {
    id: "rev-3",
    customerName: "Karthik Raja",
    productName: "Xiaomi 20000mAh 50W Power Bank",
    rating: 5,
    comment: "Charges my laptop and phone at top speed. Genuine seller, authentic sealed box.",
    date: "2 weeks ago",
  },
];

export default function CustomersPage() {
  const { orders, loading, error, reload } = useSeller();
  const [activeTab, setActiveTab] = useState<"CUSTOMERS" | "REVIEWS">("CUSTOMERS");
  const [searchTerm, setSearchTerm] = useState("");
  const [reviews, setReviews] = useState<CustomerReview[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vendor_customer_reviews");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return SAMPLE_REVIEWS;
  });

  const [replyingReview, setReplyingReview] = useState<CustomerReview | null>(null);
  const [replyText, setReplyText] = useState("");
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Group and aggregate unique customers from store orders
  const customersList = useMemo(() => {
    const map = new Map<string, CustomerRecord>();

    orders.forEach((o) => {
      const name = o.customerName || "Customer";
      const key = name.toLowerCase().trim();
      const existing = map.get(key);

      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += o.total || 0;
      } else {
        map.set(key, {
          id: `cust-${o.id}`,
          name,
          location: o.shippingAddress ? o.shippingAddress.split(",").slice(-2).join(",").trim() : "Verified Shopper",
          orderCount: 1,
          totalSpent: o.total || 0,
          lastOrderDate: o.placedAt ? formatDate(o.placedAt) : "Recent",
        });
      }
    });

    return Array.from(map.values());
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    return customersList.filter(
      (c) =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.location.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [customersList, searchTerm]);

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyingReview || !replyText.trim()) return;

    const updated = reviews.map((r) =>
      r.id === replyingReview.id ? { ...r, sellerReply: replyText.trim() } : r
    );
    setReviews(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("vendor_customer_reviews", JSON.stringify(updated));
    }
    setSuccessMsg(`Replied to ${replyingReview.customerName}'s review.`);
    setReplyingReview(null);
    setReplyText("");
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const avgRating = (
    reviews.reduce((acc, r) => acc + r.rating, 0) / (reviews.length || 1)
  ).toFixed(1);

  return (
    <>
      <PageHeader
        title="Customer Directory & Review Management"
        description="View shoppers who ordered from your storefront, monitor customer satisfaction, and respond directly to product reviews."
      />

      {successMsg && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-3 font-semibold text-positive flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      <LoadState loading={loading} error={error} onRetry={reload}>
        {/* Customer Metrics */}
        <div className="grid gap-4 sm:grid-cols-3 mb-6">
          <div className="card p-5 border border-line">
            <span className="text-xs font-semibold text-ink-3 uppercase">Total Unique Customers</span>
            <p className="text-3xl font-extrabold text-ink mt-2 num">{customersList.length}</p>
            <p className="text-xs text-ink-3 mt-1">From {orders.length} store orders</p>
          </div>

          <div className="card p-5 border border-line">
            <span className="text-xs font-semibold text-ink-3 uppercase">Average Rating</span>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-3xl font-extrabold text-ink num">{avgRating}</span>
              <div className="flex items-center text-warning">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className="w-4 h-4 fill-warning" />
                ))}
              </div>
            </div>
            <p className="text-xs text-ink-3 mt-1">Based on {reviews.length} customer feedback</p>
          </div>

          <div className="card p-5 border border-line">
            <span className="text-xs font-semibold text-ink-3 uppercase">Repeat Customer Rate</span>
            <p className="text-3xl font-extrabold text-positive mt-2 num">
              {customersList.length > 0
                ? `${Math.round(
                    (customersList.filter((c) => c.orderCount > 1).length / customersList.length) * 100
                  )}%`
                : "0%"}
            </p>
            <p className="text-xs text-ink-3 mt-1">Shoppers with multiple orders</p>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-2 border-b border-line mb-6">
          <button
            onClick={() => setActiveTab("CUSTOMERS")}
            className={`pb-3 px-4 font-bold text-sm border-b-2 transition-all ${
              activeTab === "CUSTOMERS"
                ? "border-brand text-brand"
                : "border-transparent text-ink-3 hover:text-ink"
            }`}
          >
            Customer Directory ({customersList.length})
          </button>
          <button
            onClick={() => setActiveTab("REVIEWS")}
            className={`pb-3 px-4 font-bold text-sm border-b-2 transition-all ${
              activeTab === "REVIEWS"
                ? "border-brand text-brand"
                : "border-transparent text-ink-3 hover:text-ink"
            }`}
          >
            Product Reviews & Ratings ({reviews.length})
          </button>
        </div>

        {activeTab === "CUSTOMERS" ? (
          <div className="card border border-line overflow-hidden">
            <div className="p-4 border-b border-line">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search customer by name or city..."
                  className="input pl-10"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper/60 text-xs font-bold uppercase text-ink-3">
                    <th className="py-3 px-4">Customer Name</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4 text-center">Orders</th>
                    <th className="py-3 px-4">Total Spend</th>
                    <th className="py-3 px-4 text-right">Last Purchase</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-ink-3">
                        No customers found yet. Shoppers will appear here when orders are placed.
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-paper/30">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-brand-tint text-brand-ink font-bold flex items-center justify-center text-xs">
                              {c.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-bold text-ink">{c.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-ink-2">
                          <span className="inline-flex items-center gap-1 text-xs">
                            <MapPin className="w-3.5 h-3.5 text-ink-3" /> {c.location}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-extrabold text-ink num">{c.orderCount}</td>
                        <td className="py-3.5 px-4 font-bold text-positive num">{lkr(c.totalSpent)}</td>
                        <td className="py-3.5 px-4 text-right text-ink-3 text-xs">{c.lastOrderDate}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.id} className="card p-5 border border-line">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-ink">{r.customerName}</span>
                      <span className="text-xs text-ink-3">· {r.date}</span>
                    </div>
                    <p className="text-xs text-brand font-semibold mt-0.5">{r.productName}</p>
                    <div className="flex items-center text-warning mt-1.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${s <= r.rating ? "fill-warning" : "text-line-strong"}`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-ink-2 mt-2">&ldquo;{r.comment}&rdquo;</p>
                  </div>
                  {!r.sellerReply && (
                    <button
                      onClick={() => {
                        setReplyingReview(r);
                        setReplyText("");
                      }}
                      className="btn btn-secondary btn-sm flex items-center gap-1 font-semibold"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Reply
                    </button>
                  )}
                </div>

                {r.sellerReply && (
                  <div className="mt-3.5 pt-3 border-t border-line/60 bg-paper/60 rounded-md p-3 text-xs">
                    <p className="font-bold text-ink flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-positive inline-block" /> Store Response:
                    </p>
                    <p className="text-ink-2 mt-1 italic">&ldquo;{r.sellerReply}&rdquo;</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </LoadState>

      {/* Reply to Review Modal */}
      {replyingReview && (
        <Dialog
          open
          onClose={() => setReplyingReview(null)}
          title={`Reply to ${replyingReview.customerName}`}
          description={`Review for “${replyingReview.productName}” (${replyingReview.rating}★)`}
          footer={
            <>
              <button onClick={() => setReplyingReview(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button form="review-reply-form" type="submit" className="btn btn-primary font-bold">
                Post Public Reply
              </button>
            </>
          }
        >
          <form id="review-reply-form" onSubmit={handleSendReply} className="space-y-4">
            <blockquote className="bg-paper p-3 rounded text-xs text-ink-2">
              &ldquo;{replyingReview.comment}&rdquo;
            </blockquote>
            <div>
              <label className="label">Your Store Response</label>
              <textarea
                rows={3}
                required
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Thank the customer, acknowledge their feedback, or explain resolution..."
                className="input"
              />
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

