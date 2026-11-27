"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Dices, Trophy } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { AdminGroupDetail, AdminMember, DrawResult, Installment, nextDue, paidThrough, lkr, seetuApi, SEETU_STATUS } from "@/lib/seetu";
import { ActionError, LoadState, Panel, StatTile } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";
import { DrawSchedule } from "@/components/seetu/DrawSchedule";
import { TokenBoard } from "@/components/seetu/TokenBoard";

type CashTarget = { member: AdminMember; installment: Installment };

export default function AdminSeetuGroupPage() {
  const { id } = useParams<{ id: string }>();
  const groupId = Number(id);

  const [detail, setDetail] = useState<AdminGroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [drawing, setDrawing] = useState(false);
  const [highlight, setHighlight] = useState<number | undefined>();
  const [spinTokens, setSpinTokens] = useState<number[] | undefined>();
  const [result, setResult] = useState<DrawResult | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [cash, setCash] = useState<CashTarget | null>(null);
  const [cashRef, setCashRef] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setDetail(await seetuApi.adminGroup(groupId));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    load();
    return () => clearTimeout(timer.current);
  }, [load]);

  /** The winner is picked on the server; this only plays the reveal over the eligible tokens. */
  const animate = (eligible: number[], winner: number, done: () => void) => {
    const steps = Math.max(22, eligible.length * 3);
    let i = 0;
    let last = -1;
    const tick = () => {
      i++;
      if (i >= steps) {
        setHighlight(winner);
        done();
        return;
      }
      let next = eligible[Math.floor(Math.random() * eligible.length)];
      if (eligible.length > 1) while (next === last) next = eligible[Math.floor(Math.random() * eligible.length)];
      last = next;
      setHighlight(next);
      // Ease out: fast at first, slowing down towards the reveal.
      timer.current = setTimeout(tick, 55 + Math.pow(i / steps, 3) * 420);
    };
    tick();
  };

  const runDraw = async () => {
    if (!detail) return;
    const month = detail.group.drawsCompleted + 1;
    if (!confirm(`Run the month ${month} draw now? This can't be undone, and the winner's order is sent to the seller.`)) return;
    setDrawing(true);
    setActionError(null);
    setResult(null);
    try {
      const r = await seetuApi.draw(groupId);
      setSpinTokens(r.eligibleTokens);
      animate(r.eligibleTokens, r.draw.winnerToken, () => {
        setTimeout(() => {
          setResult(r);
          setDrawing(false);
          setSpinTokens(undefined);
          load();
        }, 700);
      });
    } catch (e) {
      setActionError(errorMessage(e));
      setDrawing(false);
    }
  };

  const recordCash = async () => {
    if (!cash) return;
    setSaving(true);
    setActionError(null);
    try {
      await seetuApi.recordCash(cash.installment.id, cashRef.trim() || undefined);
      setCash(null);
      setCashRef("");
      await load();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const retryOrder = async (drawId: number) => {
    setActionError(null);
    try {
      await seetuApi.retryOrder(drawId);
      await load();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  };

  const cancel = async () => {
    if (!confirm("Cancel this seetu? Members who joined will see it as cancelled.")) return;
    try {
      await seetuApi.cancelGroup(groupId);
      await load();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  };

  return (
    <>
      <Link href="/admin/seetu" className="btn btn-ghost btn-sm -ml-3 mb-4"><ArrowLeft className="w-4 h-4" /> All seetu</Link>

      <LoadState loading={loading} error={error} onRetry={load}>
        {detail && renderBody()}
      </LoadState>

      <Dialog
        open={!!result}
        onClose={() => setResult(null)}
        title={result ? `Month ${result.draw.monthNumber} winner` : ""}
        footer={<button onClick={() => setResult(null)} className="btn btn-primary">Done</button>}
      >
        {result && (
          <div className="text-center py-2">
            <span className="mx-auto w-16 h-16 rounded-full bg-positive-tint text-positive flex items-center justify-center">
              <Trophy className="w-8 h-8" />
            </span>
            <p className="num text-[44px] font-extrabold mt-3 leading-none">Token {result.draw.winnerToken}</p>
            <p className="text-[18px] font-bold mt-2">{result.winner.fullName}</p>
            <p className="t-meta">{result.winner.phone}</p>
            <p className="t-meta mt-3">Drawn from {result.draw.eligibleCount} paid-up member{result.draw.eligibleCount === 1 ? "" : "s"}</p>
            <div className="mt-4 text-left">
              {result.draw.orderStatus === "PLACED" ? (
                <p className="rounded-md bg-positive-tint text-positive px-3.5 py-2.5 text-[14.5px] font-medium">
                  Order <span className="font-mono">{result.draw.orderNumber}</span> sent to the seller for delivery to: {result.winner.deliveryAddress}
                </p>
              ) : (
                <p className="rounded-md bg-warning-tint text-warning px-3.5 py-2.5 text-[14.5px] font-medium">
                  The winner is saved, but the order couldn&rsquo;t be placed ({result.draw.orderError}). Use &ldquo;Retry order&rdquo; in the draws list.
                </p>
              )}
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={!!cash}
        onClose={() => setCash(null)}
        title="Record cash payment"
        description={cash ? `Token ${cash.member.tokenNumber} · ${cash.member.fullName} · month ${cash.installment.monthNumber}` : undefined}
        footer={
          <>
            <button onClick={() => setCash(null)} className="btn btn-secondary">Cancel</button>
            <button onClick={recordCash} disabled={saving} className="btn btn-primary">{saving ? "Saving…" : `Received ${cash ? lkr(cash.installment.amount) : ""}`}</button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-ink-2 text-[15px]">Mark this month as paid because you collected the cash in person.</p>
          <div>
            <label htmlFor="cash-ref" className="label">Receipt number <span className="font-normal text-ink-3">(optional)</span></label>
            <input id="cash-ref" className="input" value={cashRef} onChange={(e) => setCashRef(e.target.value)} placeholder="e.g. Receipt book #142" />
          </div>
          <ActionError message={actionError} />
        </div>
      </Dialog>
    </>
  );

  function renderBody() {
    const { group, members, draws } = detail!;
    const month = group.drawsCompleted + 1;
    const notWon = members.filter((m) => !m.wonMonth);
    const eligible = notWon.filter((m) => paidThrough(m.installments, month));
    const wonMonth = Object.fromEntries(members.filter((m) => m.wonMonth).map((m) => [m.tokenNumber, m.wonMonth!]));
    const collected = members.reduce((s, m) => s + m.installments.filter((i) => i.status === "PAID").reduce((a, i) => a + i.amount, 0), 0);
    const behind = members.filter((m) => m.behindOnPayments);
    const memberById = new Map(members.map((m) => [m.tokenNumber, m]));

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-4 items-center">
            <span className="w-16 h-16 rounded-lg bg-tile overflow-hidden shrink-0">
              {group.productImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={group.productImageUrl} alt="" className="w-full h-full object-cover" />
              )}
            </span>
            <div>
              <StatusMark tone={SEETU_STATUS[group.status].tone}>{SEETU_STATUS[group.status].label}</StatusMark>
              <h1 className="t-page mt-1">{group.title}</h1>
              <p className="t-meta mt-1">{group.productName} · {lkr(group.productPrice)} · draw on day {group.drawDayOfMonth}</p>
            </div>
          </div>
          {group.status === "ENROLLING" && <button onClick={cancel} className="btn btn-danger">Cancel seetu</button>}
        </div>

        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          <StatTile label="Members" value={`${group.enrolledCount} / ${group.totalMembers}`} />
          <StatTile label="Draws done" value={`${group.drawsCompleted} / ${group.totalMembers}`} note={group.nextDrawDate ? `Next ${formatDate(group.nextDrawDate)}` : undefined} />
          <StatTile label="Collected" value={lkr(collected)} note={`of ${lkr(group.monthlyInstallment * group.totalMembers * group.totalMembers)}`} />
          <StatTile label="Behind on payments" value={String(behind.length)} tone={behind.length ? "warning" : undefined} note={behind.length ? behind.map((m) => `#${m.tokenNumber}`).join(", ") : "Everyone is up to date"} />
        </div>

        <ActionError message={!cash ? actionError : null} />

        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Panel
            title={group.status === "ACTIVE" ? `Month ${month} draw` : "Tokens"}
            action={
              group.status === "ACTIVE" && (
                <button onClick={runDraw} disabled={drawing || eligible.length === 0} className="btn btn-sm btn-primary">
                  <Dices className="w-4 h-4" /> {drawing ? "Drawing…" : "Run draw"}
                </button>
              )
            }
          >
            <TokenBoard
              total={group.totalMembers}
              taken={group.takenTokens}
              wonMonth={wonMonth}
              highlight={highlight && (drawing || result) ? highlight : undefined}
              inDraw={spinTokens}
            />
            {group.status === "ACTIVE" && !drawing && (
              <p className={`mt-4 text-[14.5px] ${eligible.length ? "text-ink-2" : "text-warning font-medium"}`}>
                {eligible.length
                  ? `${eligible.length} of ${notWon.length} remaining members have paid through month ${month} and are in this draw.`
                  : `No one is in the draw yet — ${notWon.length} remaining member(s) still owe month ${month}.`}
                {eligible.length > 0 && eligible.length < notWon.length && (
                  <> Not in the draw: {notWon.filter((m) => !eligible.includes(m)).map((m) => `#${m.tokenNumber}`).join(", ")}.</>
                )}
              </p>
            )}
            {group.status === "ENROLLING" && <p className="mt-4 text-ink-2 text-[14.5px]">Draws and payments start when all {group.totalMembers} slots are filled.</p>}
          </Panel>

          <Panel title="Draws" flush>
            <DrawSchedule group={group} draws={draws} nameFor={(d) => memberById.get(d.winnerToken)?.fullName ?? d.winnerName} />
            {draws.some((d) => d.orderStatus === "FAILED") && (
              <div className="border-t border-line p-4 space-y-2">
                {draws.filter((d) => d.orderStatus === "FAILED").map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-3 text-[14px]">
                    <span className="text-warning">Month {d.monthNumber} order not placed</span>
                    <button onClick={() => retryOrder(d.id)} className="btn btn-sm btn-secondary">Retry order</button>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        <Panel title="Payments" flush>
          {members.length === 0 ? (
            <p className="p-5 text-ink-3">No members yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Member</th>
                    {Array.from({ length: group.totalMembers }, (_, i) => <th key={i} className="text-center">M{i + 1}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => {
                    const due = nextDue(m.installments);
                    return (
                      <tr key={m.memberId}>
                        <td className="num font-bold">
                          {m.tokenNumber}
                          {m.wonMonth && <Trophy className="inline w-3.5 h-3.5 ml-1 text-positive" aria-label={`Won month ${m.wonMonth}`} />}
                        </td>
                        <td className="min-w-[180px]">
                          <p className="font-semibold">{m.fullName}</p>
                          <p className="t-meta">{m.phone}</p>
                        </td>
                        {m.installments.map((i) => {
                          const payable = group.status !== "ENROLLING" && due?.id === i.id;
                          return (
                            <td key={i.id} className="text-center px-1.5">
                              {i.status === "PAID" ? (
                                <span title={`${i.paymentMethod === "CASH" ? "Cash" : "Online"} · ${i.paymentReference ?? ""}`}
                                  className={`inline-flex w-8 h-8 rounded-md items-center justify-center text-[12px] font-bold ${
                                    m.wonMonth === i.monthNumber ? "bg-positive text-white" : "bg-positive-tint text-positive"
                                  }`}>
                                  {i.paymentMethod === "CASH" ? "₨" : "✓"}
                                </span>
                              ) : payable ? (
                                <button onClick={() => { setActionError(null); setCash({ member: m, installment: i }); }}
                                  title="Record cash payment"
                                  className={`w-8 h-8 rounded-md border-2 border-dashed text-[12px] font-bold hover:bg-brand-tint hover:border-brand ${
                                    i.overdue ? "border-critical text-critical" : "border-line-strong text-ink-3"
                                  }`}>
                                  +
                                </button>
                              ) : (
                                <span className={`inline-block w-8 h-8 rounded-md ${i.overdue ? "bg-critical-tint" : "bg-paper"}`} />
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="px-4 py-3 border-t border-line t-meta">
                ✓ paid online · ₨ paid in cash · + record a cash payment for the next unpaid month · red = overdue · dark green = month they won
              </p>
            </div>
          )}
        </Panel>

        {members.length > 0 && (
          <Panel title={`Members (${members.length} / ${group.totalMembers})`} flush>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Seetu no.</th>
                    <th>Name</th>
                    <th>Contact</th>
                    <th>Bank account</th>
                    <th>Delivery address</th>
                    <th className="text-right">To pay</th>
                    <th className="text-right">Paid</th>
                    <th className="text-right">Balance</th>
                    <th>Won</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.memberId}>
                      <td>
                        <p className="num font-bold text-[16px]">{m.tokenNumber}</p>
                        {m.spun ? <StatusMark tone="positive">Spun</StatusMark> : <StatusMark tone="warning">Not spun yet</StatusMark>}
                      </td>
                      <td>
                        <p className="font-semibold">{m.fullName}</p>
                        <p className="t-meta">Joined {formatDate(m.joinedAt)}</p>
                      </td>
                      <td><p>{m.phone}</p><p className="t-meta">{m.email}</p></td>
                      <td className="font-mono text-[14px] whitespace-nowrap">{m.bankAccountNumber ?? <span className="text-ink-3">—</span>}</td>
                      <td className="max-w-[240px] text-ink-2">{m.deliveryAddress}</td>
                      <td className="num text-right whitespace-nowrap">
                        <p className="font-semibold">{lkr(m.totalDue)}</p>
                        <p className="t-meta">{lkr(group.monthlyInstallment)} × {group.totalMembers}</p>
                      </td>
                      <td className="num text-right whitespace-nowrap text-positive font-semibold">{lkr(m.amountPaid)}</td>
                      <td className={`num text-right whitespace-nowrap font-semibold ${m.behindOnPayments ? "text-critical" : ""}`}>{lkr(m.amountRemaining)}</td>
                      <td>{m.wonMonth ? <StatusMark tone="positive">Month {m.wonMonth}</StatusMark> : <span className="text-ink-3">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      </div>
    );
  }
}
