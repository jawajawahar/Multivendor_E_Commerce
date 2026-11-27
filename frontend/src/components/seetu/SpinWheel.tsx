"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { seetuApi } from "@/lib/seetu";
import { Dialog } from "@/components/ui/Dialog";

const SIZE = 300;
const C = SIZE / 2;
const R = 140;
// Segment fills, matching the brand palette in tailwind.config.ts.
const FILLS = ["#0E5A6B", "#CFE0E4", "#09404C", "#E6EFF1"];
const TEXT = ["#FFFFFF", "#09404C", "#FFFFFF", "#09404C"];
const TAKEN_FILL = "#ECEEF1";
const TAKEN_TEXT = "#868C99";

const point = (angleDeg: number, radius: number) => {
  // 0° is straight up, angles grow clockwise.
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [C + radius * Math.cos(a), C + radius * Math.sin(a)];
};

interface SpinWheelProps {
  open: boolean;
  groupId: number;
  total: number;
  /** Numbers other members already have; shown greyed out because they can't come up. */
  taken: number[];
  onClose: () => void;
  onRevealed: (token: number) => void;
}

/**
 * One-time wheel that reveals the member's seetu number. The number is picked by the server;
 * the wheel only animates to it, so refreshing or spinning again can't change it.
 */
export function SpinWheel({ open, groupId, total, taken, onClose, onRevealed }: SpinWheelProps) {
  const [rotation, setRotation] = useState(0);
  const [state, setState] = useState<"idle" | "spinning" | "done">("idle");
  const [token, setToken] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const seg = 360 / total;
  const takenSet = new Set(taken);

  const spin = async () => {
    setState("spinning");
    setError(null);
    try {
      const result = await seetuApi.spin(groupId);
      setToken(result.tokenNumber);
      // Land the middle of the winning segment under the pointer, after six full turns,
      // with a small random offset so it doesn't always stop dead centre.
      const centre = (result.tokenNumber - 0.5) * seg;
      const wobble = (Math.random() - 0.5) * seg * 0.6;
      setRotation(360 * 6 + (360 - centre) + wobble);
    } catch (e) {
      setError(errorMessage(e));
      setState("idle");
    }
  };

  const finish = () => {
    if (state !== "spinning" || token === null) return;
    setState("done");
    onRevealed(token);
  };

  return (
    <Dialog
      open={open}
      onClose={state === "spinning" ? () => {} : onClose}
      title={state === "done" ? "Your seetu number" : "Spin for your seetu number"}
      description={state === "done" ? undefined : "You get one spin. The number it lands on is yours for this seetu."}
      width="md"
      footer={
        state === "done" ? (
          <button onClick={onClose} className="btn btn-primary">Done</button>
        ) : (
          <button onClick={spin} disabled={state === "spinning"} className="btn btn-primary btn-lg w-full sm:w-auto">
            <Sparkles className="w-4 h-4" /> {state === "spinning" ? "Spinning…" : "Spin the wheel"}
          </button>
        )
      }
    >
      <div className="flex flex-col items-center">
        <div className="relative w-full max-w-[300px] aspect-square">
          {/* Pointer */}
          <svg viewBox="0 0 40 30" className="absolute left-1/2 -translate-x-1/2 -top-1 w-9 z-10 drop-shadow" aria-hidden="true">
            <path d="M4 2 H36 L20 28 Z" fill="#14161B" />
          </svg>
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="w-full h-full"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: state === "spinning" ? "transform 5.2s cubic-bezier(0.12, 0.7, 0.12, 1)" : "none",
            }}
            onTransitionEnd={finish}
            role="img"
            aria-label={`Wheel with numbers 1 to ${total}`}
          >
            <circle cx={C} cy={C} r={R + 6} fill="#14161B" />
            {Array.from({ length: total }, (_, i) => {
              const n = i + 1;
              const [x1, y1] = point(i * seg, R);
              const [x2, y2] = point((i + 1) * seg, R);
              const largeArc = seg > 180 ? 1 : 0;
              const isTaken = takenSet.has(n) && n !== token;
              const [tx, ty] = point((i + 0.5) * seg, R * 0.74);
              return (
                <g key={n}>
                  <path
                    d={total === 1 ? `M ${C} ${C - R} A ${R} ${R} 0 1 1 ${C - 0.01} ${C - R} Z` : `M ${C} ${C} L ${x1} ${y1} A ${R} ${R} 0 ${largeArc} 1 ${x2} ${y2} Z`}
                    fill={isTaken ? TAKEN_FILL : FILLS[i % FILLS.length]}
                    stroke="#14161B"
                    strokeWidth={1}
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${(i + 0.5) * seg} ${tx} ${ty})`}
                    fontSize={total > 24 ? 11 : total > 14 ? 14 : 18}
                    fontWeight={800}
                    fill={isTaken ? TAKEN_TEXT : TEXT[i % TEXT.length]}
                  >
                    {n}
                  </text>
                </g>
              );
            })}
            <circle cx={C} cy={C} r={22} fill="#FFFFFF" stroke="#14161B" strokeWidth={3} />
          </svg>
        </div>

        {state === "done" && token !== null ? (
          <div className="mt-5 text-center" aria-live="polite">
            <p className="num text-[56px] font-extrabold leading-none text-brand">{token}</p>
            <p className="text-ink-2 mt-2">This is your seetu number. It&rsquo;s saved to your account and you can&rsquo;t spin again.</p>
          </div>
        ) : (
          <p className="mt-5 text-[14px] text-ink-3 text-center">Grey numbers are already taken by other members.</p>
        )}
        {error && <p className="mt-3 rounded-md bg-critical-tint text-critical text-[14px] font-medium px-3.5 py-2.5 w-full" role="alert">{error}</p>}
      </div>
    </Dialog>
  );
}
