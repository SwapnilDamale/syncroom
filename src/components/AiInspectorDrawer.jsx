import { X, Activity, ShieldAlert, ShieldCheck, Cpu } from 'lucide-react';

const SOURCE_BADGE_STYLES = {
  gemini: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
  cache: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  'time-gate': 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  'pre-computed': 'border-slate-600/60 bg-slate-700/40 text-slate-300',
  fallback: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
};

export default function AiInspectorDrawer({ isOpen, logs, onClose }) {
  if (!isOpen) return null;

  const spoilerCount = logs.filter((l) => l.verdict === 'SPOILER').length;
  const safeCount = logs.length - spoilerCount;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-slate-800 bg-[#0B0F19] shadow-2xl"
        role="dialog"
        aria-label="AI Inspector Drawer"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#131B2E] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-white">
                AI Spoiler Inspector
              </h2>
              <p className="text-xs text-slate-400">
                Real-time 3-layer classification log
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Inspector"
            className="rounded-lg border border-slate-700/80 bg-slate-800/60 p-1.5 text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-2 border-b border-slate-800 bg-[#0E1525] px-5 py-3">
          <div className="rounded-lg border border-slate-800 bg-[#131B2E] px-3 py-2">
            <div className="text-[11px] text-slate-400">Classified</div>
            <div className="font-mono-score text-lg font-bold text-white">
              {logs.length}
            </div>
          </div>
          <div className="rounded-lg border border-amber-500/25 bg-amber-950/15 px-3 py-2">
            <div className="text-[11px] text-amber-300/80">Spoilers Held</div>
            <div className="font-mono-score text-lg font-bold text-amber-300">
              {spoilerCount}
            </div>
          </div>
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/15 px-3 py-2">
            <div className="text-[11px] text-emerald-300/80">Safe Passed</div>
            <div className="font-mono-score text-lg font-bold text-emerald-300">
              {safeCount}
            </div>
          </div>
        </div>

        {/* Log List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-5">
          {logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
              <Cpu className="mb-2 h-8 w-8 text-slate-600" />
              <p className="text-sm">No classified messages yet.</p>
            </div>
          ) : (
            [...logs].reverse().map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-800 bg-[#131B2E] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {log.verdict === 'SPOILER' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                        <ShieldAlert className="h-3 w-3" />
                        SPOILER
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                        <ShieldCheck className="h-3 w-3" />
                        SAFE
                      </span>
                    )}

                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono-score text-[11px] text-slate-300">
                      {log.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono-score text-[10px] font-semibold ${
                        SOURCE_BADGE_STYLES[log.source] ||
                        SOURCE_BADGE_STYLES.fallback
                      }`}
                    >
                      {log.source}
                    </span>
                    <span className="font-mono-score text-[11px] text-slate-400">
                      {log.latency_ms}ms
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-sm font-medium text-white">
                  &ldquo;{log.message}&rdquo;
                </p>

                <p className="mt-1 text-xs text-slate-400">{log.reason}</p>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-2 font-mono-score text-[11px] text-slate-400">
                  <span>
                    Confidence:{' '}
                    <strong className="text-slate-200">
                      {Math.round((log.confidence ?? 0) * 100)}%
                    </strong>
                  </span>
                  <span>
                    Unlock Ball:{' '}
                    <strong className="text-slate-200">
                      {log.unlock_ball || '—'}
                    </strong>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
