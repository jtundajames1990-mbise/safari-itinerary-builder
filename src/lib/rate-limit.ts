/**
 * In-memory sliding-window limiter for public proposal endpoints.
 * Suitable for a single Node process; use a shared store (Redis/Upstash) when
 * deploying to multiple instances.
 */
const buckets = new Map<string, number[]>();
let lastPrune = Date.now();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  if (now - lastPrune > 60_000) {
    for (const [k, arr] of buckets) {
      const kept = arr.filter((t) => now - t < windowMs);
      if (kept.length === 0) buckets.delete(k);
      else buckets.set(k, kept);
    }
    lastPrune = now;
  }

  const existing = buckets.get(key) ?? [];
  const recent = existing.filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    buckets.set(key, recent);
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(windowMs - (now - recent[0]), 0),
    };
  }
  recent.push(now);
  buckets.set(key, recent);
  return { allowed: true, remaining: limit - recent.length, retryAfterMs: 0 };
}

export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "unknown";
}
