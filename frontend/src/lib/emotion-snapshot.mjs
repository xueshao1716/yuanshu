export function acceptEmotionSnapshot(current, next, authoritative = false) {
  if (!next || typeof next.serverEpoch !== 'string' || !Number.isSafeInteger(next.revision) || next.revision < 0 || !Number.isFinite(next.servedAt)) return current;
  if (!current) return authoritative ? next : current;
  if (current.serverEpoch !== next.serverEpoch) return authoritative ? next : current;
  if (next.revision < current.revision || next.revision === current.revision && next.servedAt < current.servedAt) return current;
  return next;
}
export function emotionConnectionStatus(snapshot, now = Date.now(), receivedAt = snapshot?.servedAt) {
  if (!snapshot || snapshot.status === 'unavailable' || snapshot.state === null) return 'unavailable';
  if (!Number.isFinite(receivedAt) || now - receivedAt > 60000) return 'stale';
  return snapshot.status;
}

const neutralTide = {
  tone: 'neutral', bars: [5, 8, 10, 7, 9, 6, 4],
  style: { '--sea': '#758b9d', '--sun': '#c6d1d9', '--swell': '9s' },
};
const axis = value => Number.isFinite(value) && Math.abs(value) <= 1;
const low = ['angry', 'sad', 'anxious', 'tired'];
const positive = ['loving', 'happy', 'playful'];
const known = new Set([...low, ...positive, 'curious', 'calm', 'neutral']);

// Only dialogue observations can tint the space. A task tag is not a receipt.
export function emotionTide(snapshot, status) {
  if (status !== 'observed' || snapshot?.status !== 'observed' || snapshot.sourceKind !== 'dialogue'
    || !Number.isFinite(snapshot.observedAt) || snapshot.observedAt <= 0) return neutralTide;
  const { valence, arousal, dominance, intensity, primary, tags = [] } = snapshot.state ?? {};
  if (![valence, arousal, dominance].every(axis) || !Array.isArray(tags)
    || tags.some(tag => tag !== 'user_happy' && tag !== 'task_deep')) return neutralTide;
  if (intensity != null && (!axis(intensity) || intensity < 0)) return neutralTide;
  if (primary != null && !known.has(primary)) return neutralTide;
  if (valence >= .4 && low.includes(primary) || valence < 0 && positive.includes(primary)) return neutralTide;

  return {
    tone: valence >= .4 ? 'warm' : valence < 0 ? 'cool' : 'calm',
    bars: [6, 12, 18, 10, 15, 8, 4].map(h => Math.round(h * (.84 + .36 * arousal))),
    style: {
      '--sea': `hsl(${193 - valence * 42} 48% 43%)`,
      '--sun': `hsl(${42 - valence * 18} 93% 76%)`,
      '--swell': `${9 - arousal * 3}s`,
    },
  };
}

// Old in-flight GETs must not restore a previous server epoch.
export function createEmotionReceiver() {
  let issued = 0, applied = 0, value = null, receivedAt = null;
  return {
    begin: () => ++issued,
    receive(ticket, snapshot, now = Date.now()) {
      if (ticket < applied) return value;
      const accepted = acceptEmotionSnapshot(value, snapshot, true);
      if (accepted === snapshot) { applied = ticket; value = snapshot; receivedAt = now; }
      return value;
    },
    read: () => ({ value, receivedAt }),
  };
}
