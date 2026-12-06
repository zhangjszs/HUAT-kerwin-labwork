import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequestGet, onRequestPost } from '../functions/api/stats.ts';
import { normalizeStatsPath, recentDates } from '../src/lib/stats.ts';

const origin = 'https://lab.test';
const url = `${origin}/api/stats`;
const page = '/projects/operating-system/';
const article = '/deep-dives/maze-algorithms/';

function setup(bound = true) {
	const entries = new Map();
	const lookups = [];
	const LABWORK_STATS = bound
		? {
				put: async (key, value) => entries.set(key, value),
				list: async ({ prefix, cursor = 0 }) => {
					const keys = [...entries.keys()].filter((key) => key.startsWith(prefix));
					const offset = Number(cursor);
					return {
						keys: keys.slice(offset, offset + 2).map((name) => ({ name })),
						list_complete: offset + 2 >= keys.length,
						cursor: String(offset + 2),
					};
				},
			}
		: undefined;
	const env = {
		LABWORK_STATS,
		ASSETS: {
			fetch: async (request) => {
				const { pathname, search } = new URL(request.url);
				lookups.push(pathname);
				assert.equal(search, '');
				assert.equal(request.method, 'HEAD');
				return [page, article, '/', '/about/'].includes(pathname)
					? new Response(null, { headers: { 'content-type': 'text/html; charset=utf-8' } })
					: new Response(null, { status: 404 });
			},
		},
	};
	const context = (request) => ({ request, env, waitUntil: () => {} });
	const get = () => onRequestGet(context(new Request(url)));
	const post = (path, headers = {}, body = JSON.stringify({ path })) =>
		onRequestPost(
			context(new Request(url, { method: 'POST', body, headers: { 'content-type': 'application/json', ...headers } }))
		);
	return { get, post, entries, lookups };
}

test('only canonical supported routes, campus-local dates', () => {
	for (const input of [
		'//lab.test/about',
		'/projects/../about',
		'/projects/%2e%2e',
		'/about?q=private',
		'/about\n',
		'/404/',
		'/api/stats',
		null,
	])
		assert.equal(normalizeStatsPath(input), null);
	assert.equal(normalizeStatsPath('/projects/operating-system'), page);
	assert.equal(recentDates(Date.parse('2026-12-05T16:00:00Z')).at(-1), '2026-12-06');
});

test('no binding returns successful local-mode GET, rejects writes', async () => {
	const { get, post } = setup(false);
	const result = await get();
	assert.equal(result.status, 200);
	assert.deepEqual(await result.json(), { mode: 'local' });
	assert.equal((await post('/')).status, 503);
});

test('concurrent writes use distinct keys; GET paginates totals, dates, deterministic detailed ranking', async () => {
	const { entries, get, post } = setup();
	entries.set('view:v1:2000-01-01:/about/:legacy', '');
	const results = await Promise.all([post(page), post(page), post(article), post('/')]);
	assert.ok(results.every((response) => response.status === 204));
	assert.equal(entries.size, 5);
	const response = await get();
	const stats = await response.json();
	assert.equal(response.headers.get('cache-control'), 'public, max-age=30, s-maxage=30');
	assert.equal(stats.totalViews, 5);
	assert.equal(stats.todayViews, 4);
	assert.equal(stats.daily.length, 7);
	assert.equal(
		stats.daily.reduce((sum, day) => sum + day.views, 0),
		4
	);
	assert.deepEqual(stats.topPages, [
		{ path: page, views: 2 },
		{ path: article, views: 1 },
	]);
});

test('reject external, oversized, invalid type, unknown and private paths before any write', async () => {
	const { post, entries, lookups } = setup();
	assert.equal((await post('/', { origin: 'https://external.test' })).status, 403);
	assert.equal((await post('/', { 'content-type': 'text/plain' })).status, 415);
	assert.equal((await post('/', {}, ' '.repeat(260) + '{"path":"/"}')).status, 400);
	assert.equal((await post('/projects/nonexistent/')).status, 400);
	assert.equal((await post('/projects/operating-system?email=private')).status, 400);
	assert.deepEqual(lookups, ['/projects/nonexistent/']);
	assert.equal(entries.size, 0);
});

test('acknowledge known crawlers and headless browsers without reading bodies or touching KV or assets', async () => {
	const { entries, get, post, lookups } = setup();
	for (const userAgent of [
		'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
		'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/140.0.0.0 Safari/537.36',
		'Mozilla/5.0 Chrome/140.0.0.0 Chrome-Lighthouse',
	]) {
		const response = await post(page, { 'user-agent': userAgent }, 'body intentionally not JSON');
		assert.equal(response.status, 204);
		assert.equal(await response.text(), '');
	}
	assert.equal(entries.size, 0);
	assert.deepEqual(lookups, []);
	assert.equal((await (await get()).json()).totalViews, 0);
});

test('ordinary browser visits still count', async () => {
	const { entries, get, post, lookups } = setup();
	const userAgent = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36';
	const response = await post(page, { 'user-agent': userAgent, origin, 'sec-fetch-site': 'same-origin' });
	assert.equal(response.status, 204);
	assert.equal(entries.size, 1);
	assert.deepEqual(lookups, [page]);
	assert.equal((await (await get()).json()).totalViews, 1);
});
