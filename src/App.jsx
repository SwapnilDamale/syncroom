import { useState, useEffect, useMemo } from 'react';
import { DELAY_OPTIONS, MATCH_EVENTS } from './data/matchData';
import { classifyMessage } from './utils/classifierClient';
import MatchControlBar from './components/MatchControlBar';
import LivePane from './components/LivePane';
import ViewerPane from './components/ViewerPane';
import AiInspectorDrawer from './components/AiInspectorDrawer';

function buildScriptedMessages(upToIndex) {
  return MATCH_EVENTS.slice(0, upToIndex + 1).map((ev) => ({
    ...ev.scriptedMsg,
    senderBallIndex: ev.index,
    ballLabel: ev.ball,
    unlock_ball: ev.ball,
  }));
}

function buildInitialLogs(upToIndex) {
  return MATCH_EVENTS.slice(0, upToIndex + 1).map((ev) => ({
    id: `log-${ev.scriptedMsg.id}`,
    message: ev.scriptedMsg.text,
    verdict: ev.scriptedMsg.is_spoiler ? 'SPOILER' : 'SAFE',
    category: ev.scriptedMsg.category,
    confidence: ev.scriptedMsg.confidence,
    reason: ev.scriptedMsg.reason,
    unlock_ball: ev.ball,
    latency_ms: ev.scriptedMsg.latency_ms,
    source: ev.scriptedMsg.source,
  }));
}

export default function App() {
  // Start at Over 19.1 (index 2) so reviewers immediately see a live Spoiler Shield Card
  const [liveBallIndex, setLiveBallIndex] = useState(2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [delaySeconds, setDelaySeconds] = useState(30);
  const [customMessages, setCustomMessages] = useState([]);
  const [customLogs, setCustomLogs] = useState([]);
  const [isClassifying, setIsClassifying] = useState(false);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

  const ballLag = useMemo(() => {
    const found = DELAY_OPTIONS.find((d) => d.seconds === delaySeconds);
    return found ? found.ballLag : 2;
  }, [delaySeconds]);

  const viewerBallIndex = Math.max(0, liveBallIndex - ballLag);

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;

    const intervalMs = speed === 2 ? 1500 : 3000;
    const timer = setInterval(() => {
      setLiveBallIndex((prev) => {
        if (prev >= MATCH_EVENTS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPlaying, speed]);

  // Combine scripted messages up to liveBallIndex with custom messages sent at <= liveBallIndex
  const visibleMessages = useMemo(() => {
    const scripted = buildScriptedMessages(liveBallIndex);
    const activeCustom = customMessages.filter(
      (m) => m.senderBallIndex <= liveBallIndex
    );
    return [...scripted, ...activeCustom].sort(
      (a, b) => a.senderBallIndex - b.senderBallIndex
    );
  }, [liveBallIndex, customMessages]);

  const inspectorLogs = useMemo(() => {
    const scriptedLogs = buildInitialLogs(liveBallIndex);
    return [...scriptedLogs, ...customLogs];
  }, [liveBallIndex, customLogs]);

  const handleTogglePlay = () => {
    if (liveBallIndex >= MATCH_EVENTS.length - 1 && !isPlaying) {
      setLiveBallIndex(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setLiveBallIndex(0);
    setCustomMessages([]);
    setCustomLogs([]);
  };

  const handleScrub = (nextIndex) => {
    setLiveBallIndex(nextIndex);
  };

  const handleSendCustomMessage = async (text) => {
    const senderBallIndex = liveBallIndex;
    const currentEvent = MATCH_EVENTS[senderBallIndex];
    const isViewerBehind = senderBallIndex > viewerBallIndex;
    const unseenEvents = MATCH_EVENTS.slice(
      viewerBallIndex + 1,
      senderBallIndex + 1
    ).map((ev) => ({
      ball: ev.ball,
      score: ev.score,
      eventType: ev.eventType,
      isHighImpact: ev.isHighImpact,
      commentary: ev.commentary,
    }));

    const msgId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    // Optimistic insert: Friend A sees it immediately; delayed viewer holds it fail-closed while AI checks
    const optimisticMessage = {
      id: msgId,
      sender: 'Friend A',
      text,
      senderBallIndex,
      ballLabel: currentEvent.ball,
      is_spoiler: isViewerBehind,
      isPendingClassification: isViewerBehind,
      category: isViewerBehind ? 'ambiguous_hype' : 'safe',
      confidence: 1,
      reason: 'Checking message...',
      masked_preview: isViewerBehind
        ? `Checking message before Over ${currentEvent.ball}...`
        : '',
      unlock_ball: currentEvent.ball,
      source: 'pending',
    };

    setCustomMessages((prev) => [...prev, optimisticMessage]);
    setIsClassifying(true);

    const result = await classifyMessage({
      message: text,
      senderBallIndex,
      viewerBallIndex,
      unseenEvents,
      unlockBall: currentEvent.ball,
    });

    setIsClassifying(false);

    setCustomMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              is_spoiler: result.is_spoiler,
              isPendingClassification: false,
              category: result.category,
              confidence: result.confidence,
              reason: result.reason,
              masked_preview: result.masked_preview,
              unlock_ball: result.unlock_ball,
              source: result.source,
            }
          : m
      )
    );

    const newLog = {
      id: `log-${msgId}`,
      message: text,
      verdict: result.is_spoiler ? 'SPOILER' : 'SAFE',
      category: result.category,
      confidence: result.confidence,
      reason: result.reason,
      unlock_ball: result.unlock_ball,
      latency_ms: result.latency_ms,
      source: result.source,
    };

    setCustomLogs((prev) => [...prev, newLog]);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0F19] text-slate-100">
      <MatchControlBar
        liveBallIndex={liveBallIndex}
        isPlaying={isPlaying}
        speed={speed}
        delaySeconds={delaySeconds}
        inspectorCount={inspectorLogs.length}
        isInspectorOpen={isInspectorOpen}
        onTogglePlay={handleTogglePlay}
        onReset={handleReset}
        onToggleSpeed={() => setSpeed((s) => (s === 1 ? 2 : 1))}
        onScrub={handleScrub}
        onChangeDelay={setDelaySeconds}
        onToggleInspector={() => setIsInspectorOpen((o) => !o)}
      />

      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-4 p-3 sm:p-5 lg:grid-cols-2">
        <LivePane
          liveBallIndex={liveBallIndex}
          messages={visibleMessages}
          isClassifying={isClassifying}
          onSendMessage={handleSendCustomMessage}
        />

        <ViewerPane
          viewerBallIndex={viewerBallIndex}
          delaySeconds={delaySeconds}
          messages={visibleMessages}
        />
      </main>

      <AiInspectorDrawer
        isOpen={isInspectorOpen}
        logs={inspectorLogs}
        onClose={() => setIsInspectorOpen(false)}
      />
    </div>
  );
}
