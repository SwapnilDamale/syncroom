import {
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  Activity,
  Clock,
  Gauge,
} from 'lucide-react';
import { DELAY_OPTIONS, MATCH_EVENTS, MATCH_META } from '../data/matchData';

export default function MatchControlBar({
  liveBallIndex,
  isPlaying,
  speed,
  delaySeconds,
  inspectorCount,
  isInspectorOpen,
  onTogglePlay,
  onReset,
  onToggleSpeed,
  onScrub,
  onChangeDelay,
  onToggleInspector,
}) {
  const currentEvent = MATCH_EVENTS[liveBallIndex];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0B0F19]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1600px] px-3 py-2.5 sm:px-5">
        {/* Top Row: Brand, Match Title, Inspector Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold tracking-wide text-emerald-300 shadow-sm shadow-emerald-950/50">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>SyncRoom</span>
            </div>
            <h1 className="text-xs font-semibold text-slate-200 sm:text-sm">
              {MATCH_META.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={onToggleInspector}
            aria-expanded={isInspectorOpen}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              isInspectorOpen
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700/80 bg-[#131B2E] text-slate-200 hover:border-slate-600 hover:bg-slate-800'
            }`}
          >
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            <span>AI Inspector</span>
            <span className="rounded-full bg-slate-800 px-1.5 py-0.5 font-mono-score text-[11px] text-emerald-300">
              {inspectorCount}
            </span>
          </button>
        </div>

        {/* Bottom Row: Playback Controls, Ball Scrubber, Delay Selector */}
        <div className="mt-2.5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Play/Pause, Reset, Speed, Scrubber */}
          <div className="flex flex-1 flex-wrap items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onReset}
                title="Reset timeline to 18.5"
                className="inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-[#131B2E] p-1.5 text-slate-300 transition hover:border-slate-600 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleSpeed}
                title="Toggle playback speed"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#131B2E] px-2.5 py-1.5 font-mono-score text-xs font-semibold text-slate-200 transition hover:border-slate-600"
              >
                <Gauge className="h-3.5 w-3.5 text-amber-400" />
                <span>{speed}x</span>
              </button>
            </div>

            {/* Ball Timeline Scrubber */}
            <div className="flex min-w-[220px] flex-1 items-center gap-2.5 rounded-lg border border-slate-800 bg-[#131B2E]/90 px-3 py-1.5">
              <span className="font-mono-score text-[11px] font-semibold text-slate-400">
                18.5
              </span>
              <input
                type="range"
                min={0}
                max={MATCH_EVENTS.length - 1}
                step={1}
                value={liveBallIndex}
                onChange={(e) => onScrub(Number(e.target.value))}
                aria-label="Ball Timeline Scrubber"
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-700 accent-emerald-500"
              />
              <span className="font-mono-score text-[11px] font-semibold text-slate-400">
                19.6
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono-score text-[11px] font-bold text-emerald-300">
                Over {currentEvent.ball}
              </span>
            </div>
          </div>

          {/* Stream Delay Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="mr-1 flex items-center gap-1 text-xs font-medium text-slate-400">
              <Clock className="h-3.5 w-3.5 text-amber-400" />
              <span>OTT Lag:</span>
            </div>
            <div className="inline-flex rounded-lg border border-slate-800 bg-[#131B2E] p-0.5">
              {DELAY_OPTIONS.map((opt) => {
                const active = delaySeconds === opt.seconds;
                return (
                  <button
                    key={opt.seconds}
                    type="button"
                    onClick={() => onChangeDelay(opt.seconds)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? opt.seconds === 0
                          ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                          : 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.seconds}s
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
