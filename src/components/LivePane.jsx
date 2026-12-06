import { useState, useRef, useEffect } from 'react';
import { Radio, Send, Sparkles, Tv } from 'lucide-react';
import { MATCH_EVENTS, QUICK_TEST_SPOILERS } from '../data/matchData';

export default function LivePane({
  liveBallIndex,
  messages,
  isClassifying,
  onSendMessage,
}) {
  const [draft, setDraft] = useState('');
  const feedEndRef = useRef(null);

  const currentEvent = MATCH_EVENTS[liveBallIndex];

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#131B2E] shadow-xl shadow-black/30">
      {/* Pane Header */}
      <div className="flex items-center justify-between border-b border-slate-800/90 bg-slate-900/50 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <Tv className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              Friend A <span className="font-normal text-slate-400">(Live TV • 0s Delay)</span>
            </h2>
            <p className="text-[11px] text-emerald-400">
              Broadcast feed • Unmasked chat
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
          <Radio className="h-3 w-3 animate-pulse" />
          LIVE
        </span>
      </div>

      {/* Live Scoreboard */}
      <div className="border-b border-slate-800/80 bg-[#0E1525] px-4 py-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              SA
            </span>
            <span className="font-mono-score text-2xl font-extrabold text-white">
              {currentEvent.score}
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono-score text-xs font-semibold text-emerald-300">
              Over {currentEvent.ball}
            </span>
          </div>
          <div className="font-mono-score text-xs font-semibold text-slate-300">
            {currentEvent.equation}
          </div>
        </div>
        <p
          className={`mt-1.5 text-xs font-medium ${
            currentEvent.isHighImpact ? 'text-amber-300' : 'text-slate-300'
          }`}
        >
          {currentEvent.commentary}
        </p>
      </div>

      {/* Unmasked Chat Feed */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-4 min-h-[280px] max-h-[420px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className="rounded-xl border border-slate-800/90 bg-[#0F1627] p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-300">
                  {msg.sender}
                </span>
                <span className="font-mono-score text-[10px] text-slate-500">
                  Over {msg.ballLabel}
                </span>
              </div>
              {msg.is_spoiler && (
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  {msg.category}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-100">{msg.text}</p>
          </div>
        ))}
        <div ref={feedEndRef} />
      </div>

      {/* Quick-Test Spoiler Buttons + Custom Input */}
      <div className="border-t border-slate-800/90 bg-slate-900/40 p-3 sm:p-4">
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 mr-1">
            <Sparkles className="h-3 w-3 text-amber-400" />
            Quick test:
          </span>
          {QUICK_TEST_SPOILERS.map((btn) => (
            <button
              key={btn.label}
              type="button"
              disabled={isClassifying}
              onClick={() => onSendMessage(btn.text)}
              className="rounded-full border border-slate-700/80 bg-[#0B0F19] px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-50"
            >
              {btn.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Send live message as Friend A..."
            className="flex-1 rounded-xl border border-slate-700/80 bg-[#0B0F19] px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-emerald-500/70"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isClassifying}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </section>
  );
}
