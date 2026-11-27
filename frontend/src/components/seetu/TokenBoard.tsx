import { Trophy } from "lucide-react";

interface TokenBoardProps {
  total: number;
  taken: number[];
  /** token → month it won */
  wonMonth?: Record<number, number>;
  mine?: number;
  selected?: number;
  /** Token lit up by the draw animation. */
  highlight?: number;
  /** Tokens still in the draw; others are dimmed while it runs. */
  inDraw?: number[];
  onSelect?: (token: number) => void;
}

/** Numbered tokens 1..N. Used to pick a token when joining and to run the draw. */
export function TokenBoard({ total, taken, wonMonth = {}, mine, selected, highlight, inDraw, onSelect }: TokenBoardProps) {
  const takenSet = new Set(taken);
  const drawSet = inDraw ? new Set(inDraw) : null;

  return (
    <ul className="grid grid-cols-5 sm:grid-cols-6 gap-2" aria-label="Tokens">
      {Array.from({ length: total }, (_, i) => i + 1).map((t) => {
        const isTaken = takenSet.has(t);
        const won = wonMonth[t];
        const free = !isTaken;
        const selectable = !!onSelect && free;
        const dimmed = drawSet && !drawSet.has(t);
        const state =
          highlight === t
            ? "bg-brand text-white border-brand scale-110 shadow-lift"
            : selected === t
            ? "bg-brand-tint border-brand text-brand-ink ring-2 ring-brand/25"
            : won
            ? "bg-positive-tint border-positive/40 text-positive"
            : mine === t
            ? "bg-white border-ink text-ink"
            : isTaken
            ? "bg-paper border-line text-ink-2"
            : "bg-white border-dashed border-line-strong text-ink-3";

        return (
          <li key={t}>
            <button
              type="button"
              disabled={!selectable}
              onClick={() => selectable && onSelect?.(t)}
              aria-pressed={selected === t}
              aria-label={`Token ${t}${won ? `, won month ${won}` : isTaken ? ", taken" : ", free"}${mine === t ? ", yours" : ""}`}
              className={`w-full aspect-square rounded-lg border-2 flex flex-col items-center justify-center transition-all duration-100 ${state} ${
                dimmed ? "opacity-30" : ""
              } ${selectable ? "hover:border-brand cursor-pointer" : "cursor-default"}`}
            >
              <span className="num text-[18px] sm:text-[20px] font-extrabold leading-none">{t}</span>
              <span className="text-[10.5px] font-semibold mt-1 leading-none h-3">
                {won ? (
                  <span className="inline-flex items-center gap-0.5"><Trophy className="w-2.5 h-2.5" />M{won}</span>
                ) : mine === t ? (
                  "You"
                ) : free && onSelect ? (
                  "Free"
                ) : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
