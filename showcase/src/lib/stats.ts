export interface TrafficStats {
	mode: 'cloud' | 'local';
	totalViews: number;
	todayViews: number;
	daily: { date: string; views: number }[];
	topPages: { path: string; views: number }[];
}

export interface ViewCounts {
	totalViews: number;
	daily: Record<string, number>;
	pages: Record<string, number>;
}

export function normalizeStatsPath(value: unknown) {
	if (typeof value !== 'string' || value.length > 128) return null;
	if (value === '/') return value;
	return /^\/(?:about|(?:projects|deep-dives)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?)\/?$/.test(value) && value.trim() === value
		? value.replace(/\/?$/, '/')
		: null;
}

export function recentDates(now = Date.now()) {
	// Use the campus time zone consistently, regardless of browser or edge region.
	return Array.from({ length: 7 }, (_, i) => new Date(now + (8 - (6 - i) * 24) * 3600000).toISOString().slice(0, 10));
}

export function emptyCounts(): ViewCounts {
	return { totalViews: 0, daily: {}, pages: {} };
}

export function summarize(counts: ViewCounts, mode: TrafficStats['mode'], dates = recentDates()): TrafficStats {
	const daily = dates.map((date) => ({ date, views: counts.daily[date] || 0 }));
	const topPages = Object.entries(counts.pages)
		.filter(([path, views]) => /^\/(projects|deep-dives)\/.+/.test(path) && views > 0)
		.sort(([pa, a], [pb, b]) => b - a || pa.localeCompare(pb))
		.slice(0, 8)
		.map(([path, views]) => ({ path, views }));
	return { mode, totalViews: counts.totalViews, todayViews: daily.at(-1)?.views ?? 0, daily, topPages };
}
