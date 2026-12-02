"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { seetuApi } from "@/lib/seetu-api";
import { InstallmentView, MembershipView } from "@/lib/seetu-types";
import { useStore } from "@/lib/store-context";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Landmark,
  UploadCloud,
} from "lucide-react";

const BANKS = [
  "Commercial Bank of Ceylon",
  "Bank of Ceylon (BOC)",
  "Hatton National Bank (HNB)",
  "Sampath Bank",
  "People's Bank",
  "Seylan Bank",
  "Nations Trust Bank (NTB)",
  "DFCC Bank",
  "NDB Bank",
  "Other Bank",
];

export default function SeetuInstallmentPayPage() {
  const params = useParams<{ installmentId: string }>();
  const router = useRouter();
  const { session } = useStore();
  const installmentId = Number(params.installmentId);

  const [memberships, setMemberships] = useState<MembershipView[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [customBank, setCustomBank] = useState("");
  const [reference, setReference] = useState("");
  const [depositDate, setDepositDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      setLoading(false);
      return;
    }
    setLoading(true);
    seetuApi
      .getMyMemberships()
      .then((data) => setMemberships(data || []))
      .catch((err) => setLoadError(err.message || "Failed to load installment details"))
      .finally(() => setLoading(false));
  }, [session]);

  const match = useMemo(() => {
    for (const m of memberships) {
      const inst = m.installments.find((i) => i.id === installmentId);
      if (inst) return { membership: m, installment: inst };
    }
    return null;
  }, [memberships, installmentId]);

  useEffect(() => {
    if (!match) return;
    const inst: InstallmentView = match.installment;
    if (inst.bankName) {
      if (BANKS.includes(inst.bankName)) {
        setSelectedBank(inst.bankName);
      } else {
        setSelectedBank("Other Bank");
        setCustomBank(inst.bankName);
      }
    }
    if (inst.paymentReference) setReference(inst.paymentReference);
    if (inst.depositDate) setDepositDate(inst.depositDate);
    if (inst.paymentNotes) setNotes(inst.paymentNotes);
  }, [match]);

  useEffect(() => {
    if (!slipFile) {
      setPreviewUrl(null);
      return;
    }
    if (slipFile.type.startsWith("image/")) {
      const url = URL.createObjectURL(slipFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(null);
  }, [slipFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSubmitError(null);
    if (!file) {
      setSlipFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError("Bank slip file must be 5 MB or smaller.");
      return;
    }
    setSlipFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bankName = selectedBank === "Other Bank" ? customBank.trim() : selectedBank;
    if (!bankName) {
      setSubmitError("Please enter the bank name you paid through.");
      return;
    }
    if (!reference.trim()) {
      setSubmitError("Please enter the bank slip or transaction reference number.");
      return;
    }
    if (!slipFile) {
      setSubmitError("Please upload your bank transfer slip (image or PDF).");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await seetuApi.submitBankSlip(installmentId, {
        bankName,
        reference: reference.trim(),
        depositDate,
        notes: notes.trim() || undefined,
        slip: slipFile,
      });
      router.push(`/seetu/mine?submitted=${match?.installment.monthNumber ?? ""}`);
    } catch (err: any) {
      setSubmitError(err.message || "Failed to submit bank slip");
      setSubmitting(false);
    }
  };

  if (!session) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-ink mb-2">Sign in to pay your Seetu installment</h1>
        <p className="text-sm text-ink-3 mb-6">Upload your bank transfer slip for admin verification.</p>
        <Link href={`/login?next=/seetu/mine/pay/${installmentId}`} className="btn btn-primary bg-brand text-white">
          Sign In
        </Link>
      </div>
    );
  }

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-20 text-center text-ink-3">Loading payment form...</div>;
  }

  if (loadError || !match) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <p className="text-critical font-semibold mb-4">{loadError || "Installment not found in your Seetu memberships."}</p>
        <Link href="/seetu/mine" className="btn btn-secondary text-sm">
          Back to My Seetus
        </Link>
      </div>
    );
  }

  const { membership, installment } = match;
  const { group } = membership;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link href="/seetu/mine" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-3 hover:text-ink mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to My Seetu Dues
      </Link>

      <div className="bg-white rounded-2xl border border-line shadow-xs overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-paper/50 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Seetu Bank Payment Submission
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-ink mt-0.5">
              {group.title} · Month {installment.monthNumber}
            </h1>
            <p className="text-xs text-ink-3 mt-1">
              {group.productName} · Turn #{membership.tokenNumber ?? "Pending"}
              {installment.dueDate ? ` · Due ${installment.dueDate}` : ""}
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-[11px] font-bold uppercase text-ink-4 block">Installment Amount</span>
            <span className="text-2xl font-black text-brand num">₹{installment.amount.toLocaleString("en-IN")}</span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Status Notices */}
          {installment.status === "PAID" && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>This month&rsquo;s installment is already verified and marked as Paid.</span>
            </div>
          )}

          {installment.status === "PENDING_VERIFICATION" && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Slip Submitted — Waiting for Admin Verification</p>
                <p className="text-xs mt-0.5">
                  Bank: <strong>{installment.bankName}</strong> · Ref:{" "}
                  <strong className="font-mono">{installment.paymentReference}</strong>. Once verified by Admin, this month will be marked Paid.
                </p>
              </div>
            </div>
          )}

          {installment.status === "REJECTED" && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Previous Slip Rejected by Admin</p>
                <p className="text-xs mt-0.5">
                  Reason: <strong>{installment.rejectionReason || "Please upload a clearer, valid bank slip."}</strong>
                </p>
              </div>
            </div>
          )}

          {group.status === "ENROLLING" && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Payments open once every slot ({group.enrolledCount}/{group.totalMembers}) in this Seetu group is filled.
              </span>
            </div>
          )}

          {/* Platform Bank Deposit Details */}
          <div className="rounded-xl border border-line bg-paper/40 p-4">
            <div className="flex items-center gap-2 font-bold text-sm text-ink mb-2.5">
              <Landmark className="w-4 h-4 text-brand" />
              <span>Official Hashnate Bank Account Details</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-ink-4 block">Account Name</span>
                <span className="font-bold text-ink">Hashnate Marketplace (Pvt) Ltd</span>
              </div>
              <div>
                <span className="text-ink-4 block">Bank &amp; Branch</span>
                <span className="font-bold text-ink">Commercial Bank · Colombo Main</span>
              </div>
              <div>
                <span className="text-ink-4 block">Account Number</span>
                <span className="font-mono font-bold text-ink">1000 4589 2210</span>
              </div>
              <div>
                <span className="text-ink-4 block">Payment Purpose / Remark</span>
                <span className="font-mono font-bold text-brand">
                  SEETU-{group.id}-M{installment.monthNumber}-T{membership.tokenNumber ?? ""}
                </span>
              </div>
            </div>
          </div>

          {/* Submission Form */}
          {installment.status !== "PAID" && installment.status !== "PENDING_VERIFICATION" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="bankSelect" className="label">
                    Which Bank Did You Pay From / To?
                  </label>
                  <div className="relative">
                    <select
                      id="bankSelect"
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="input font-semibold"
                    >
                      {BANKS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedBank === "Other Bank" ? (
                  <div>
                    <label htmlFor="customBank" className="label">
                      Enter Bank Name
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-ink-4 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="customBank"
                        required
                        value={customBank}
                        onChange={(e) => setCustomBank(e.target.value)}
                        placeholder="e.g. Cargills Bank"
                        className="input pl-9"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="depositDate" className="label">
                      Deposit / Transfer Date
                    </label>
                    <input
                      id="depositDate"
                      type="date"
                      required
                      value={depositDate}
                      onChange={(e) => setDepositDate(e.target.value)}
                      className="input"
                    />
                  </div>
                )}
              </div>

              {selectedBank === "Other Bank" && (
                <div>
                  <label htmlFor="depositDate2" className="label">
                    Deposit / Transfer Date
                  </label>
                  <input
                    id="depositDate2"
                    type="date"
                    required
                    value={depositDate}
                    onChange={(e) => setDepositDate(e.target.value)}
                    className="input"
                  />
                </div>
              )}

              <div>
                <label htmlFor="slipRef" className="label">
                  Bank Slip / Transaction Reference Number
                </label>
                <input
                  id="slipRef"
                  required
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. TXN-98451203 or Slip Receipt No."
                  className="input font-mono"
                />
              </div>

              <div>
                <label htmlFor="slipFile" className="label">
                  Upload Bank Payment Slip (JPG, PNG, WEBP or PDF · Max 5MB)
                </label>
                <label
                  htmlFor="slipFile"
                  className="mt-1 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-line hover:border-brand bg-paper/40 p-6 cursor-pointer transition-colors text-center"
                >
                  <UploadCloud className="w-8 h-8 text-brand mb-2" />
                  <span className="text-sm font-semibold text-ink">
                    {slipFile ? slipFile.name : "Click to upload your bank slip / receipt"}
                  </span>
                  <span className="text-xs text-ink-3 mt-1">
                    {slipFile
                      ? `${(slipFile.size / 1024).toFixed(1)} KB`
                      : "Clear photo of bank deposit slip or online transfer screenshot"}
                  </span>
                  <input
                    id="slipFile"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {previewUrl && (
                  <div className="mt-3 p-3 rounded-xl border border-line bg-paper/30 flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="Slip preview" className="max-h-64 rounded-lg object-contain" />
                  </div>
                )}
                {slipFile && slipFile.type === "application/pdf" && (
                  <div className="mt-3 p-3 rounded-xl border border-line bg-paper/30 flex items-center gap-2 text-xs font-semibold text-ink">
                    <FileText className="w-4 h-4 text-brand" />
                    <span>PDF Receipt Attached: {slipFile.name}</span>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="payNotes" className="label">
                  Additional Notes / Branch (Optional)
                </label>
                <textarea
                  id="payNotes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Paid via CDM machine at Wellawatte branch"
                  className="input"
                />
              </div>

              {submitError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="pt-2 flex flex-wrap justify-end gap-3">
                <Link href="/seetu/mine" className="btn btn-secondary">
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting || group.status !== "ACTIVE"}
                  className="btn btn-primary bg-brand text-white hover:bg-brand-ink font-semibold"
                >
                  {submitting ? "Submitting Slip…" : "Submit Bank Slip for Verification"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
