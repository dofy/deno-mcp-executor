const kv = await Deno.openKv();

export async function kvSet(
  key: string,
  value: unknown,
  ttlSeconds?: number,
): Promise<{ ok: boolean }> {
  const opts = ttlSeconds ? { expireIn: ttlSeconds * 1000 } : undefined;
  const res = await kv.set([key], value, opts);
  return { ok: res.ok };
}

export async function kvGet(key: string): Promise<{ found: boolean; value: unknown }> {
  const entry = await kv.get([key]);
  if (entry.value === null) return { found: false, value: null };
  return { found: true, value: entry.value };
}

export async function kvList(prefix: string, limit = 20): Promise<{ keys: string[] }> {
  // Use a lexicographic range scan so that single-segment keys like ["prefix:a"]
  // are matched when listing by prefix string "prefix:".
  // kv.list({ prefix: [prefix] }) only matches keys with [prefix, ...rest] structure,
  // so we use start/end range instead.
  const iter = kv.list<unknown>(
    { start: [prefix], end: [prefix + "￿"] },
    { limit },
  );
  const keys: string[] = [];
  for await (const entry of iter) {
    keys.push(entry.key[0] as string);
  }
  return { keys };
}

export async function appendHistory(
  sessionId: string,
  entry: unknown,
): Promise<void> {
  const histKey = `sessions/${sessionId}/history`;
  const existing = await kv.get<unknown[]>([histKey]);
  const arr = existing.value ?? [];
  arr.push(entry);
  await kv.set([histKey], arr);
}
