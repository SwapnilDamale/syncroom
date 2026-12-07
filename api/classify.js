import crypto from 'node:crypto';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

// In-memory cache keyed by normalized message + unseen events hash
const classificationCache = new Map();

function hashUnseenEvents(unseenEvents = []) {
  const signature = unseenEvents
    .map((e) => `${e.ball}:${e.score}:${e.eventType || ''}:${e.commentary || ''}`)
    .join('|');
  return crypto.createHash('sha1').update(signature).digest('hex').slice(0, 12);
}

function normalizeMessage(message = '') {
  return message.trim().toLowerCase().replace(/\s+/g, ' ');
}

function buildMaskedPreview(category, unlockBall) {
  const ballLabel = unlockBall ? `Over ${unlockBall}` : 'upcoming ball';
  switch (category) {
    case 'hinglish_slang':
      return `Hinglish reaction held until ${ballLabel}`;
    case 'implicit':
      return `Big reaction held until ${ballLabel}`;
    case 'explicit':
      return `Match update held until ${ballLabel}`;
    case 'ambiguous_hype':
      return `Hype reaction held until ${ballLabel}`;
    default:
      return `Message held until ${ballLabel}`;
  }
}

function runHeuristicFallback(message, unseenEvents = [], unlockBall) {
  const text = message.trim();
  const lower = text.toLowerCase();

  const hasWicketOrBoundary = unseenEvents.some((ev) => {
    const c = (ev.commentary || '').toLowerCase();
    return (
      ev.isHighImpact ||
      c.includes('wicket') ||
      c.includes('four') ||
      c.includes('six') ||
      c.includes('win') ||
      c.includes('wide')
    );
  });

  // Off-topic / food / stream check whitelist when no explicit cricket keywords
  const offTopicPatterns = /\b(biryani|ice cream|pizza|dinner|order|stream|froze|wifi|lag|sound|audio)\b/i;
  const hinglishSpoilerTerms = /\b(gaya|gayi|gaye|khatam|jeet|jeete|pakda|chakka|chauka|arey|yaar|bhai|bhau|statue|banao|out|gone)\b/i;
  const explicitCricketTerms = /\b(wicket|out|gone|four|six|caught|bowled|lbw|wide|no ball|won|win|champions|trophy|runs?|balls?|off \d+|needed)\b/i;
  const implicitHypeTerms = /\b(no+|no way|omg|oh my god|what a catch|heart|breathe|unbelievable|crazy|insane|sky|surya|hardik|miller|rabada|nortje|maharaj)\b/i;

  const lettersOnly = text.replace(/[^a-zA-Z]/g, '');
  const isAllCapsHype =
    lettersOnly.length >= 4 && lettersOnly === lettersOnly.toUpperCase();
  const hasDramaticEmoji = /[\u{1F62D}\u{1F480}\u{1F451}\u{1F3C6}\u{1F525}\u{1F631}\u{1F92F}\u{1F622}\u{1F1EE}\u{1F1F3}]/u.test(
    text
  );

  if (offTopicPatterns.test(lower) && !explicitCricketTerms.test(lower) && !hinglishSpoilerTerms.test(lower)) {
    return {
      is_spoiler: false,
      category: 'safe',
      confidence: 0.92,
      reason: 'Off-topic / stream logistics message with no match outcome clue',
      masked_preview: '',
    };
  }

  if (explicitCricketTerms.test(lower)) {
    return {
      is_spoiler: true,
      category: 'explicit',
      confidence: 0.93,
      reason: 'Explicit cricket outcome, player, or match equation reference in unseen window',
      masked_preview: buildMaskedPreview('explicit', unlockBall),
    };
  }

  if (hinglishSpoilerTerms.test(lower)) {
    return {
      is_spoiler: true,
      category: 'hinglish_slang',
      confidence: 0.89,
      reason: 'Hinglish cricket reaction or slang linked to unseen ball events',
      masked_preview: buildMaskedPreview('hinglish_slang', unlockBall),
    };
  }

  if (implicitHypeTerms.test(lower) || (hasWicketOrBoundary && (isAllCapsHype || hasDramaticEmoji))) {
    const category = isAllCapsHype && !implicitHypeTerms.test(lower) ? 'ambiguous_hype' : 'implicit';
    return {
      is_spoiler: true,
      category,
      confidence: 0.84,
      reason: hasWicketOrBoundary
        ? 'High-emotion reaction or player mention during an unseen wicket/boundary'
        : 'Emotional match reaction tied to unseen balls',
      masked_preview: buildMaskedPreview(category, unlockBall),
    };
  }

  if (isAllCapsHype || hasDramaticEmoji) {
    return {
      is_spoiler: true,
      category: 'ambiguous_hype',
      confidence: 0.72,
      reason: 'All-caps or dramatic emoji spike during unseen match action',
      masked_preview: buildMaskedPreview('ambiguous_hype', unlockBall),
    };
  }

  return {
    is_spoiler: false,
    category: 'safe',
    confidence: 0.8,
    reason: 'No match outcome or emotional spoiler cues detected',
    masked_preview: '',
  };
}

async function classifyWithGemini(message, unseenEvents, unlockBall, apiKey) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3000);

  const unseenSummary = unseenEvents
    .map((e) => `- Ball ${e.ball} (${e.score}): ${e.commentary}`)
    .join('\n');

  const systemInstruction = `You are SyncRoom's real-time live-sports spoiler classifier.
A viewer is lagging behind live TV. They have NOT seen the events listed under UNSEEN_EVENTS yet.
Classify the incoming chat message from the live viewer.

Rules:
- Mark is_spoiler=true if the message reveals or strongly hints at ANY event in UNSEEN_EVENTS via:
  1. "explicit": direct scores, wickets, boundaries, equations ("9 off 2"), or results ("WIN", "OUT").
  2. "implicit": emotional reactions ("NOOO 😭", "omg", "what just happened", "heart stopped") that spoil or hint at a big moment in UNSEEN_EVENTS.
  3. "hinglish_slang": Hindi/Hinglish cricket slang or reactions ("bhai gaya 💀", "jeet gaye", "arey yaar", "SKY statue banao").
  4. "ambiguous_hype": sudden all-caps hype, short shock exclamations ("WTF", "INSANE", "BROOO"), player worship ("SKY 👑"), or dramatic emoji spikes during unseen key moments.
- When in doubt about an emotional or cricket-related message while a wicket, boundary, wide, or match win is in UNSEEN_EVENTS, err on the side of protecting the viewer (is_spoiler=true).
- Mark is_spoiler=false and category="safe" ONLY for clearly off-topic chat ("who wants biryani?", "ice cream?", "pizza?"), stream lag talk, or pre-ball predictions that do not reveal unseen outcomes.

Return strict JSON matching:
{
  "is_spoiler": boolean,
  "category": "safe" | "explicit" | "implicit" | "hinglish_slang" | "ambiguous_hype",
  "confidence": number (0.0 to 1.0),
  "reason": string (concise, under 18 words),
  "masked_preview": string (e.g. "Big reaction held until Over ${unlockBall || 'next'}", empty if safe)
}`;

  const userPrompt = `UNSEEN_EVENTS:
${unseenSummary || 'None'}

INCOMING_MESSAGE:
"${message}"`;

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Empty Gemini response');
    }

    const parsed = JSON.parse(rawText);
    const validCategories = ['safe', 'explicit', 'implicit', 'hinglish_slang', 'ambiguous_hype'];
    const category = validCategories.includes(parsed.category)
      ? parsed.category
      : parsed.is_spoiler
      ? 'implicit'
      : 'safe';

    const isSpoiler = Boolean(parsed.is_spoiler);

    return {
      is_spoiler: isSpoiler,
      category,
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.88,
      reason: parsed.reason || 'Classified by Gemini against unseen match events',
      masked_preview: isSpoiler
        ? parsed.masked_preview || buildMaskedPreview(category, unlockBall)
        : '',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const startedAt = Date.now();
  const {
    message = '',
    senderBallIndex = 0,
    viewerBallIndex = 0,
    unseenEvents = [],
    unlockBall = '',
  } = req.body || {};

  const trimmed = String(message).trim();
  if (!trimmed) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const resolvedUnlockBall =
    unlockBall ||
    (unseenEvents.length > 0 ? unseenEvents[unseenEvents.length - 1].ball : '');

  // Layer 1: Deterministic Time Gate
  if (senderBallIndex <= viewerBallIndex) {
    return res.status(200).json({
      is_spoiler: false,
      category: 'safe',
      confidence: 1.0,
      reason: 'Viewer already saw this ball',
      masked_preview: '',
      unlock_ball: resolvedUnlockBall,
      latency_ms: Date.now() - startedAt,
      source: 'time-gate',
    });
  }

  // Layer 2: In-Memory Cache
  const cacheKey = `${normalizeMessage(trimmed)}::${hashUnseenEvents(unseenEvents)}`;
  if (classificationCache.has(cacheKey)) {
    const cached = classificationCache.get(cacheKey);
    return res.status(200).json({
      ...cached,
      unlock_ball: resolvedUnlockBall,
      latency_ms: Date.now() - startedAt,
      source: 'cache',
    });
  }

  // Layer 3: Gemini API + Layer 4: Heuristic Fallback
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  let result;
  let source = 'fallback';

  if (apiKey && apiKey !== 'your_key_here') {
    try {
      result = await classifyWithGemini(trimmed, unseenEvents, resolvedUnlockBall, apiKey);
      source = 'gemini';
    } catch {
      result = runHeuristicFallback(trimmed, unseenEvents, resolvedUnlockBall);
      source = 'fallback';
    }
  } else {
    result = runHeuristicFallback(trimmed, unseenEvents, resolvedUnlockBall);
    source = 'fallback';
  }

  classificationCache.set(cacheKey, result);

  return res.status(200).json({
    ...result,
    unlock_ball: resolvedUnlockBall,
    latency_ms: Date.now() - startedAt,
    source,
  });
}
