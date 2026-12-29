import { createHmac, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';

const maxBytes = 32768;
const minute = 60000;
const secret = randomBytes(32);
const buckets = new Map<string, { until: number; count: number }>();

function reject(status: number, error: string, retry?: number) {
  return Response.json({ error }, { status, headers: retry ? { 'Retry-After': String(retry) } : {} });
}

// Store short-lived fingerprints, never raw addresses. This limit is per server process.
function limit(scope: string, value: string, maximum: number, period: number) {
  const now = Date.now();
  const key = createHmac('sha256', secret).update(scope + ':' + value).digest('hex');
  let bucket = buckets.get(key);
  if (!bucket || bucket.until <= now) {
    if (buckets.size >= 2048) {
      for (const [id, entry] of buckets) if (entry.until <= now) buckets.delete(id);
      if (buckets.size >= 2048) return reject(429, 'Please try again later.', 60);
    }
    bucket = { count: 0, until: now + period };
    buckets.set(key, bucket);
  }
  if (++bucket.count > maximum) {
    return reject(429, 'Too many requests. Please try again later.', Math.ceil((bucket.until - now) / 1000));
  }
}

export function limitSender(action: string, contact: string) {
  return limit(action + ':sender', contact.trim().toLowerCase(), 3, 10 * minute);
}

export async function readPublicForm(req: Request, action: string, site = new URL(req.url).origin): Promise<Response | Record<string, unknown>> {
  const origin = req.headers.get('origin');
  // Next may internally rewrite the request URL to localhost. Compare the
  // original Host for direct loopback previews; never trust forwarded hosts.
  const host = req.headers.get('host');
  const local = host && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
    && (origin === 'http://' + host || origin === 'https://' + host);
  if (req.headers.get('sec-fetch-site') === 'cross-site' ||
      (origin && !local && origin !== site)) {
    return reject(403, 'Submit the form on the Camping Lodge website.');
  }
  if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return reject(415, 'Expected JSON.');
  }
  // Only enable this when the hosting proxy overwrites the configured header.
  const header = process.env.TRUSTED_CLIENT_IP_HEADER;
  const ip = header && req.headers.get(header)?.trim();
  if (ip && isIP(ip)) {
    const denied = limit(action + ':ip', ip, 10, 10 * minute);
    if (denied) return denied;
  }
  const busy = limit(action + ':global', '', 60, minute);
  if (busy) return busy;
  if (Number(req.headers.get('content-length')) > maxBytes) return reject(413, 'Form too large.');
  const reader = req.body?.getReader();
  if (!reader) return reject(400, 'Missing form.');
  try {
    const bytes = new Uint8Array(maxBytes);
    let used = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (used + value.length > maxBytes) {
        await reader.cancel();
        return reject(413, 'Form too large.');
      }
      bytes.set(value, used);
      used += value.length;
    }
    const body = JSON.parse(new TextDecoder().decode(bytes.subarray(0, used)));
    if (body && typeof body === 'object' && !Array.isArray(body) && !body.website) return body;
  } catch {
    return reject(400, 'Invalid form.');
  } finally {
    reader.releaseLock();
  }
  return reject(400, 'Invalid form.');
}
