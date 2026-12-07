import { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldAlert, CheckCircle2 } from 'lucide-react';

const CATEGORY_LABELS = {
  implicit: 'Implicit Spoiler',
  hinglish_slang: 'Hinglish Slang',
  explicit: 'Explicit',
  ambiguous_hype: 'Ambiguous Hype',
  safe: 'Safe',
};

export default function SpoilerShieldCard({ message, viewerBallIndex }) {
  const [isPeeked, setIsPeeked] = useState(false);

  const isCaughtUp = message.senderBallIndex <= viewerBallIndex;
  const isHeldSpoiler = message.is_spoiler && !isCaughtUp;
  const wasUnlockedSpoiler = message.is_spoiler && isCaughtUp;
  const ballsRemaining = Math.max(0, message.senderBallIndex - viewerBallIndex);

  if (isHeldSpoiler) {
    const categoryLabel = message.isPendingClassification
      ? 'Scanning...'
      : CATEGORY_LABELS[message.category] || 'Spoiler Shield';

    return (
      <div className="rounded-xl border border-amber-500/45 bg-amber-950/20 p-3 shadow-sm transition-all">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-200">
              {message.sender}
            </span>
            <span className="font-mono-score text-[10px] text-slate-400">
              @ Over {message.ballLabel}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
              <ShieldAlert className="h-3 w-3" />
              {categoryLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsPeeked((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-200 transition hover:bg-amber-500/20"
          >
            {isPeeked ? (
              <>
                <EyeOff className="h-3 w-3" />
                <span>Hide</span>
              </>
            ) : (
              <>
                <Eye className="h-3 w-3" />
                <span>Peek anyway</span>
              </>
            )}
          </button>
        </div>

        {/* Masked preview or peeked content */}
        <div className="mt-2">
          {isPeeked ? (
            <p className="rounded-lg bg-slate-900/70 px-2.5 py-2 text-sm text-amber-100 ring-1 ring-amber-500/25">
              {message.text}
            </p>
          ) : (
            <div className="relative overflow-hidden rounded-lg bg-slate-900/60 px-2.5 py-2">
              <p
                aria-hidden="true"
                className="select-none text-sm text-slate-300 blur-[6px]"
              >
                {message.text}
              </p>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <Lock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>
                  {message.masked_preview ||
                    `Spoiler held until Over ${message.ballLabel}`}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-amber-300/80">
          <span className="font-mono-score">
            Unlocks in {ballsRemaining} {ballsRemaining === 1 ? 'ball' : 'balls'}
          </span>
          <span className="uppercase tracking-wider text-[10px] text-amber-400/70">
            Shield Active
          </span>
        </div>
      </div>
    );
  }

  // Normal safe message OR unlocked spoiler
  return (
    <div
      className={`rounded-xl border p-3 transition-all ${
        wasUnlockedSpoiler
          ? 'animate-spoiler-reveal border-emerald-500/35 bg-emerald-950/15'
          : 'border-slate-800/90 bg-[#0F1627]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-200">
            {message.sender}
          </span>
          <span className="font-mono-score text-[10px] text-slate-500">
            Over {message.ballLabel}
          </span>
        </div>

        {wasUnlockedSpoiler && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            Synced &amp; Unlocked
          </span>
        )}
      </div>

      <p className="mt-1 text-sm text-slate-100">{message.text}</p>
    </div>
  );
}
