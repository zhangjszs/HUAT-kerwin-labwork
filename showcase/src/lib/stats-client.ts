import { emptyCounts, normalizeStatsPath, recentDates, summarize, type TrafficStats } from './stats';

const KEY = 'labwork-stats:v1';
const API = '/api/stats';
const DEDUPE_MS = 30000;
const REFRESH_MS = 30000;
const FETCH_OPTIONS: RequestInit = { credentials: 'omit', referrerPolicy: 'no-referrer' };

function emptyLocal() {
	return { ...emptyCounts(), recent: {} as Record<string, number> };
}

let memory = emptyLocal();
let snapshot = summarize(memory, 'local');
let updated = 0;
let pending: Promise<void> | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function readLocal() {
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return memory;
		const saved = JSON.parse(raw) as Partial<ReturnType<typeof emptyLocal>>;
		return {
			totalViews: count(saved.totalViews),
			pages: validRecord(saved.pages, (key) => normalizeStatsPath(key) === key),
			recent: validRecord(saved.recent, (key) => normalizeStatsPath(key) === key),
			daily: validRecord(saved.daily, (key) => recentDates().includes(key)),
		};
	} catch {
		return memory;
	}
}

function count(value: unknown): number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function validRecord(value: unknown, accepts: (key: string) => boolean): Record<string, number> {
	if (!value || typeof value !== 'object') return {};
	return Object.fromEntries(
		Object.entries(value)
			.filter(([key]) => accepts(key))
			.map(([key, n]) => [key, count(n)])
	);
}

function publish(next: TrafficStats) {
	if (JSON.stringify(snapshot) === JSON.stringify(next)) return;
	snapshot = next;
	for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent) {
	if ((event.key === KEY || event.key === null) && snapshot.mode === 'local') publish(summarize(readLocal(), 'local'));
}

function updateWhileVisible() {
	if (document.visibilityState === 'visible') void refreshStats();
}

function syncVisibility() {
	if (timer !== undefined) clearInterval(timer);
	timer = undefined;
	if (document.visibilityState === 'visible' && listeners.size > 0) {
		updateWhileVisible();
		timer = setInterval(updateWhileVisible, REFRESH_MS);
	}
}

export function subscribeStats(listener: () => void) {
	const wasEmpty = listeners.size === 0;
	listeners.add(listener);
	if (wasEmpty) {
		window.addEventListener('storage', onStorage);
		window.addEventListener('focus', updateWhileVisible);
		document.addEventListener('visibilitychange', syncVisibility);
		syncVisibility();
	}
	return () => {
		listeners.delete(listener);
		if (listeners.size === 0) {
			window.removeEventListener('storage', onStorage);
			window.removeEventListener('focus', updateWhileVisible);
			document.removeEventListener('visibilitychange', syncVisibility);
			syncVisibility();
		}
	};
}

export function getStatsSnapshot() {
	return snapshot;
}

function isCloudStats(value: unknown): value is TrafficStats {
	if (!value || typeof value !== 'object') return false;
	const v = value as Partial<TrafficStats>;
	return (
		v.mode === 'cloud' &&
		count(v.totalViews) === v.totalViews &&
		count(v.todayViews) === v.todayViews &&
		Array.isArray(v.daily) &&
		v.daily.length === 7 &&
		v.daily.every((d) => d && /^\d{4}-\d{2}-\d{2}$/.test(d.date) && count(d.views) === d.views) &&
		Array.isArray(v.topPages) &&
		v.topPages.length <= 8 &&
		v.topPages.every((p) => p && normalizeStatsPath(p.path) === p.path && count(p.views) === p.views)
	);
}

export function refreshStats(): Promise<void> {
	if (pending) return pending;
	if (Date.now() - updated < REFRESH_MS) return Promise.resolve();
	pending = (async () => {
		try {
			const response = await fetch(API, { ...FETCH_OPTIONS, signal: AbortSignal.timeout(3500) });
			if (response.ok) {
				const payload: unknown = await response.json();
				if (isCloudStats(payload)) {
					publish(payload);
					return;
				}
			}
		} catch {
			// Standalone preview, an unbound deployment, or a temporarily offline browser.
		} finally {
			updated = Date.now();
		}
		publish(summarize(readLocal(), 'local'));
	})().finally(() => {
		pending = undefined;
	});
	return pending;
}

export function recordView(rawPath: string): void {
	const path = normalizeStatsPath(rawPath);
	if (!path) return;
	const now = Date.now();
	const local = readLocal();
	const previous = local.recent[path] ?? 0;
	if (previous <= now && now - previous < DEDUPE_MS) return;
	const dates = recentDates(now);
	const today = dates[dates.length - 1]!;
	local.totalViews += 1;
	local.daily = Object.fromEntries(dates.map((date) => [date, (local.daily[date] ?? 0) + Number(date === today)]));
	local.pages[path] = (local.pages[path] ?? 0) + 1;
	local.recent = Object.fromEntries(
		Object.entries(local.recent).filter(([, last]) => now >= last && now - last < DEDUPE_MS)
	);
	local.recent[path] = now;
	memory = local;
	try {
		localStorage.setItem(KEY, JSON.stringify(local));
	} catch {
		// Counts stay in memory when storage is disabled.
	}
	if (snapshot.mode === 'local') publish(summarize(local, 'local', dates));
	void refreshStats().then(async () => {
		if (snapshot.mode !== 'cloud') return;
		try {
			const response = await fetch(API, {
				...FETCH_OPTIONS,
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ path }),
				keepalive: true,
			});
			if (!response.ok) throw new Error('stats unavailable');
		} catch {
			updated = 0;
			publish(summarize(readLocal(), 'local'));
		}
	});
}
