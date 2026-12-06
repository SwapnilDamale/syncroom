import { useRef, useEffect } from 'react';
import { Shield, Smartphone, Wifi } from 'lucide-react';
import { MATCH_EVENTS } from '../data/matchData';
import SpoilerShieldCard from './SpoilerShieldCard';

export default function ViewerPane({
  viewerBallIndex,
  delaySeconds,
  messages,
}) {
  const feedEndRef = useRef(null);
  const viewerEvent = MATCH_EVENTS[viewerBallIndex];

  const heldCount = messages.filter(
    (m) => m.is_spoiler && m.senderBallIndex > viewerBallIndex
  ).length;

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, viewerBallIndex]);

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#131B2E] shadow-xl shadow-black/30">
      {/* Pane Header */}
      <div className="flex items-center justify-between border-b border-slate-800/90 bg-slate-900/50 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              delaySeconds === 0
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-amber-500/15 text-amber-400'
            }`}
          >
            <Smartphone className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              You{' '}
              <span className="font-normal text-slate-400">
                (Delayed OTT • {delaySeconds === 0 ? '0s Synced' : `-${delaySeconds}s Behind`})
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Spoiler Shield active • Auto-unlocks on catch-up
            </p>
          </div>
        </div>

        {heldCount > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
            <Shield className="h-3 w-3" />
            {heldCount} Held
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
            <Wifi className="h-3 w-3" />
            Clear
          </span>
        )}
      </div>

      {/* Delayed Scoreboard */}
      <div className="border-b border-slate-800/80 bg-[#0E1525] px-4 py-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              SA
            </span>
            <span className="font-mono-score text-2xl font-extrabold text-white">
              {viewerEvent.score}
            </span>
            <span
              className={`rounded px-2 py-0.5 font-mono-score text-xs font-semibold ${
                delaySeconds === 0
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              Over {viewerEvent.ball}
            </span>
          </div>
          <div className="font-mono-score text-xs font-semibold text-slate-300">
            {viewerEvent.equation}
          </div>
        </div>
        <p className="mt-1.5 text-xs font-medium text-slate-300">
          {viewerEvent.commentary}
        </p>
      </div>

      {/* Synced Group Chat Feed */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-4 min-h-[280px] max-h-[515px]">
        {messages.map((msg) => (
          <SpoilerShieldCard
            key={msg.id}
            message={msg}
            viewerBallIndex={viewerBallIndex}
          />
        ))}
        <div ref={feedEndRef} />
      </div>
    </section>
  );
}
