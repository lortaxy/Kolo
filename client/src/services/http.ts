/** fetch + JSON with a timeout that also respects a caller-supplied AbortSignal. */
export async function fetchJson<T>(url: string, signal?: AbortSignal, timeoutMs = 7000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const forward = () => controller.abort();
  signal?.addEventListener('abort', forward);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forward);
  }
}

/** Tiny in-memory TTL cache – keeps us polite towards the free OSM services. */
export class TtlCache<T> {
  private readonly store = new Map<string, { value: T; expires: number }>();
  constructor(private readonly ttlMs: number, private readonly maxEntries = 300) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry || entry.expires < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T) {
    if (this.store.size >= this.maxEntries) this.store.delete(this.store.keys().next().value as string);
    this.store.set(key, { value, expires: Date.now() + this.ttlMs });
  }
}
