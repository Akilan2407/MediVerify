import crypto from 'crypto';

export const GENESIS_HASH = '0'.repeat(64);

/**
 * Normalise object lexicographically for deterministic serialisation
 */
export function normalise(obj) {
  if (obj === null || obj === undefined) return null;
  if (typeof obj === 'object') {
    if (Array.isArray(obj)) {
      return obj.map(normalise);
    }
    const sortedKeys = Object.keys(obj).sort();
    const res = {};
    for (const key of sortedKeys) {
      res[key] = normalise(obj[key]);
    }
    return res;
  }
  if (typeof obj === 'number') {
    return obj;
  }
  return obj;
}

/**
 * Canonicalise JSON payload to compact form with sorted keys
 */
export function canonicalise(bill) {
  if (typeof bill !== 'object' || bill === null) {
    throw new TypeError('expected dict');
  }
  if (Object.keys(bill).length === 0) {
    throw new TypeError('bill must not be empty');
  }
  const normalised = normalise(bill);
  return JSON.stringify(normalised);
}

/**
 * Hash raw payload (dict, string, or Buffer)
 */
export function hashPayload(data) {
  let raw;
  if (typeof data === 'object' && data !== null) {
    raw = canonicalise(data);
  } else if (typeof data === 'string') {
    raw = data;
  } else if (Buffer.isBuffer(data)) {
    raw = data;
  } else {
    throw new TypeError(`Unsupported payload type: ${typeof data}`);
  }
  return crypto.createHash('sha256').update(raw).digest('hex');
}

/**
 * Normalise a date string or Date object to python isoformat (using +00:00 instead of Z)
 */
export function formatTimestamp(ts) {
  let dateObj = ts instanceof Date ? ts : new Date(ts);
  if (isNaN(dateObj.getTime())) {
    return String(ts);
  }
  let iso = dateObj.toISOString(); // e.g. 2026-06-11T01:19:42.123Z
  // Python isoformat uses +00:00 instead of Z, and typically has 6 decimal places for microseconds.
  // JS only has 3 decimal places for milliseconds. Let's pad it to 6 digits to match python's microsecond precision:
  // e.g. 2026-06-11T01:19:42.123Z -> 2026-06-11T01:19:42.123000+00:00
  return iso.replace(/\.(\d+)Z$/, (match, p1) => `.${p1.padEnd(6, '0')}+00:00`);
}

/**
 * Compute current block hash
 */
export function computeBlockHash(index, timestamp, billHash, previousHash) {
  const formattedTs = formatTimestamp(timestamp);
  const canonical = `${index}|${formattedTs}|${billHash}|${previousHash}`;
  return crypto.createHash('sha256').update(canonical).digest('hex');
}
