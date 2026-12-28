// A delay histogram has no timestamps. Sample monotonic gaps independently
// and snapshot the in-flight requests at recovery, not at the 30s flush.
const isStream = request => /\/stream$/.test(request.path);

export function createStallSampler(last = performance.now()) {
  let peak = null;
  return {
    sample(now, wall, inflight) {
      const sampleMs = Math.round(now - last);
      last = now;
      if (sampleMs < 1900 || sampleMs <= (peak?.sampleMs || 0)) return;
      const inflightTop = Array.from(inflight || [], ([id, v]) => ({ id, path: v.path, ms: wall - v.at }))
        .filter(v => v.ms >= 0)
        .sort((a, b) => Number(isStream(a)) - Number(isStream(b)) || b.ms - a.ms)
        .slice(0, 3);
      peak = { sampleMs, stallFrom: new Date(wall - sampleMs).toISOString(),
        stallUntil: new Date(wall).toISOString(), inflightTop };
    },
    take() {
      const result = peak;
      peak = null;
      return result;
    },
  };
}
