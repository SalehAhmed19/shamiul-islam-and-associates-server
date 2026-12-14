// Pure in-memory dedupe for the public visitor counter.
// Zero dependencies beyond node:crypto so it can be unit-tested with plain
// `node` — see tests/backend.test.js in the admin package.
//
// This is abuse *sanity*, not security: it stops the old
// GET /api/stats/visitors?increment=true refresh-loop inflation for honest
// browsers, but a determined caller can rotate IP/User-Agent. The count is
// a vanity metric; do not build anything security-sensitive on it.
const crypto = require("crypto");

const DAY_MS = 24 * 60 * 60 * 1000;

/** Stable, non-reversible key for one (IP, User-Agent) pair. */
function visitorKey(ip, userAgent) {
  return crypto
    .createHash("sha256")
    .update(`${ip || "unknown"}|${userAgent || "unknown"}`)
    .digest("hex");
}

/**
 * createDedupe(windowMs) -> { shouldCount(key, now?), size() }
 * shouldCount returns true (and records the key) the first time a key is
 * seen within the window; false for repeats inside the window. Expired
 * entries are pruned opportunistically so the map cannot grow unbounded.
 * State is per-process: it resets on restart and is not shared between
 * instances — acceptable for a single-instance deployment.
 */
function createDedupe(windowMs = DAY_MS) {
  const seen = new Map(); // key -> last counted timestamp (ms)

  function prune(now) {
    for (const [key, ts] of seen) {
      if (now - ts >= windowMs) seen.delete(key);
    }
  }

  return {
    shouldCount(key, now = Date.now()) {
      const last = seen.get(key);
      if (last !== undefined && now - last < windowMs) return false;
      seen.set(key, now);
      if (seen.size > 10000) prune(now);
      return true;
    },
    size() {
      return seen.size;
    },
  };
}

module.exports = { DAY_MS, visitorKey, createDedupe };
