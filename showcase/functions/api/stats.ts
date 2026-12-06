import { emptyCounts, normalizeStatsPath, recentDates, summarize } from '../../src/lib/stats.ts';

interface StatsKv {
	put(key: string, value: string): Promise<void>;
	list(options: { prefix: string; limit: number; cursor?: string }): Promise<{
		keys: { name: string }[];
		list_complete: boolean;
		cursor?: string;
	}>;
}

interface StatsContext {
	request: Request;
	env: { LABWORK_STATS?: StatsKv; ASSETS: { fetch(request: Request): Promise<Response> } };
	waitUntil(promise: Promise<unknown>): void;
}

const PREFIX = 'view:v1:';
const SCAN_LIMIT = 32;
const BODY_LIMIT = 256;
const CACHE_CONTROL = 'public, max-age=30, s-maxage=30';
const AUTOMATED_AGENT =
	/(?:bot|crawler|spider|slurp|bingpreview|facebookexternalhit|lighthouse|headlesschrome|phantomjs|playwright|puppeteer|selenium)/i;

function noContent() {
	return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

function json(body: unknown, status = 200, cache = 'no-store') {
	return Response.json(body, {
		status,
		headers: { 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' },
	});
}

async function readBody(request: Request): Promise<unknown> {
	const reader = request.body?.getReader();
	if (!reader) return null;
	const decoder = new TextDecoder('utf-8', { fatal: true });
	let text = '';
	let bytes = 0;
	try {
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			bytes += value.length;
			if (bytes > BODY_LIMIT) {
				await reader.cancel();
				return null;
			}
			text += decoder.decode(value, { stream: true });
		}
		return JSON.parse(text + decoder.decode()) as unknown;
	} catch {
		return null;
	} finally {
		reader.releaseLock();
	}
}

export async function onRequestGet({ request, env, waitUntil }: StatsContext): Promise<Response> {
	const kv = env.LABWORK_STATS;
	if (!kv) return json({ mode: 'local' });
	const edgeCache = (globalThis.caches as (CacheStorage & { default?: Cache }) | undefined)?.default;
	// Canonical cache key: never vary by supplied query, session, or identity.
	const cacheKey = new Request(new URL('/api/stats', request.url));
	try {
		const cached = await edgeCache?.match(cacheKey).catch(() => undefined);
		if (cached) return cached;
		const dates = recentDates();
		const counts = emptyCounts();
		let cursor: string | undefined;
		// Each accepted view owns an immutable key; no read/modify/write counter races.
		for (let i = 0; i < SCAN_LIMIT; i += 1) {
			const result = await kv.list({ prefix: PREFIX, limit: 1000, ...(cursor ? { cursor } : {}) });
			for (const { name } of result.keys) {
				const suffix = name.slice(PREFIX.length);
				const date = suffix.slice(0, 10);
				const path = normalizeStatsPath(suffix.split(':')[1]);
				if (!path) continue;
				counts.totalViews += 1;
				if (dates.includes(date)) counts.daily[date] = (counts.daily[date] ?? 0) + 1;
				counts.pages[path] = (counts.pages[path] ?? 0) + 1;
			}
			if (result.list_complete) {
				const response = json(summarize(counts, 'cloud', dates), 200, CACHE_CONTROL);
				if (edgeCache) waitUntil(edgeCache.put(cacheKey, response.clone()).catch(() => undefined));
				return response;
			}
			if (!result.cursor || result.cursor === cursor) break;
			cursor = result.cursor;
		}
		// Do not mislabel a partial namespace scan as an exact historical total.
		return json({ mode: 'local', reason: 'aggregation-capacity' });
	} catch {
		return json({ mode: 'local', reason: 'storage-unavailable' });
	}
}

export async function onRequestPost({ request, env }: StatsContext): Promise<Response> {
	const origin = new URL(request.url).origin;
	const suppliedOrigin = request.headers.get('origin');
	if ((suppliedOrigin && suppliedOrigin !== origin) || request.headers.get('sec-fetch-site') === 'cross-site')
		return json({ error: 'same-origin-required' }, 403);
	// Obvious automation does not consume body parsing, asset lookup or storage.
	// This is a counting heuristic, not an identity check; never persist the UA.
	if (AUTOMATED_AGENT.test(request.headers.get('user-agent') ?? '')) return noContent();
	const kv = env.LABWORK_STATS;
	if (!kv) return json({ mode: 'local' }, 503);
	if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json')
		return json({ error: 'application/json required' }, 415);
	const body = await readBody(request);
	const path = body && typeof body === 'object' && 'path' in body ? normalizeStatsPath(body.path) : null;
	if (!path) return json({ error: 'invalid-path' }, 400);
	try {
		// Only routes in the deployed build qualify, including newly published content.
		const asset = await env.ASSETS.fetch(new Request(new URL(path, origin), { method: 'HEAD' }));
		if (!asset.ok || !asset.headers.get('content-type')?.startsWith('text/html'))
			return json({ error: 'unknown-path' }, 400);
		const today = recentDates().at(-1);
		// The random suffix identifies an event, never a browser or person.
		await kv.put(`${PREFIX}${today}:${path}:${crypto.randomUUID()}`, '');
		return noContent();
	} catch {
		return json({ mode: 'local', reason: 'storage-unavailable' }, 503);
	}
}
