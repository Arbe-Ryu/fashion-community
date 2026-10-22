/** 간단한 메모리 rate limit (프로토타입). 운영(Vercel 다중 인스턴스)에서는 Upstash/DB 기반으로 교체 */
const hits = new Map<string, number[]>();
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) return false;
  arr.push(now);
  hits.set(key, arr);
  return true;
}
