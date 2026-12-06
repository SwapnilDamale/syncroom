/**
 * Calls the /api/classify endpoint to classify a live message against unseen events.
 */
export async function classifyMessage({
  message,
  senderBallIndex,
  viewerBallIndex,
  unseenEvents,
  unlockBall,
}) {
  const startedAt = performance.now();

  try {
    const response = await fetch('/api/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        senderBallIndex,
        viewerBallIndex,
        unseenEvents,
        unlockBall,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return {
      is_spoiler: Boolean(data.is_spoiler),
      category: data.category || 'safe',
      confidence: typeof data.confidence === 'number' ? data.confidence : 0.85,
      reason: data.reason || 'Classified by SyncRoom API',
      masked_preview: data.masked_preview || '',
      unlock_ball: data.unlock_ball || unlockBall,
      latency_ms:
        typeof data.latency_ms === 'number'
          ? data.latency_ms
          : Math.round(performance.now() - startedAt),
      source: data.source || 'fallback',
    };
  } catch {
    const isBehind = senderBallIndex > viewerBallIndex;
    return {
      is_spoiler: isBehind,
      category: isBehind ? 'implicit' : 'safe',
      confidence: 0.7,
      reason: isBehind
        ? 'Offline fallback: held until viewer catches up'
        : 'Viewer already saw this ball',
      masked_preview: isBehind ? `Message held until Over ${unlockBall}` : '',
      unlock_ball: unlockBall,
      latency_ms: Math.round(performance.now() - startedAt),
      source: 'fallback',
    };
  }
}
