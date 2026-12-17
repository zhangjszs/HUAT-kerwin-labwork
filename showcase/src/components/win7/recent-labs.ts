import type { LabworkManifest } from '../../lib/labwork-manifest';
import type { LabTab } from './desktop-target';
import type { Translate } from './model';

export type RecentLab = { id: 'explorer' | 'reader'; slug: string } | { id: 'labs'; tab: LabTab };
const key = 'labos-recent-labs-v1';
const limit = 4;
const labNames: Record<LabTab, [string, string]> = {
	maze: ['迷宫寻路', 'Maze pathfinding'],
	red: ['RED 队列', 'RED queue'],
	schedule: ['进程调度', 'Process scheduling'],
	core408: ['408 核心实验', '408 core labs'],
};

export function recentLabKey(target: RecentLab) {
	return `${target.id}:${target.id === 'labs' ? target.tab : target.slug}`;
}

export function recentLabName(target: RecentLab, manifest: LabworkManifest, t: Translate) {
	if (target.id === 'labs') return t(...labNames[target.tab]);
	return (target.id === 'explorer' ? manifest.projects : manifest.articles).find((item) => item.slug === target.slug)
		?.title;
}

export function addRecentLab(previous: RecentLab[], target: RecentLab) {
	const id = recentLabKey(target);
	if (previous[0] && recentLabKey(previous[0]) === id) return previous;
	return [target, ...previous.filter((item) => recentLabKey(item) !== id)].slice(0, limit);
}

export function readRecentLabs(manifest: LabworkManifest, storage?: Pick<Storage, 'getItem'>) {
	try {
		const value: unknown = JSON.parse((storage ?? localStorage).getItem(key) ?? '[]');
		if (!Array.isArray(value)) return [];
		const seen = new Set<string>();
		const cleaned: RecentLab[] = [];
		for (const row of value) {
			if (typeof row !== 'object' || row === null) continue;
			const { id, tab, slug } = row;
			const target: RecentLab | null =
				id === 'labs' && (tab === 'maze' || tab === 'red' || tab === 'schedule' || tab === 'core408')
					? { id, tab }
					: (id === 'explorer' || id === 'reader') && typeof slug === 'string'
						? { id, slug }
						: null;
			if (!target || !recentLabName(target, manifest, (zh) => zh) || seen.has(recentLabKey(target))) continue;
			seen.add(recentLabKey(target));
			cleaned.push(target);
			if (cleaned.length === limit) break;
		}
		return cleaned;
	} catch {
		return [];
	}
}

export function writeRecentLabs(items: RecentLab[], storage?: Pick<Storage, 'setItem'>) {
	try {
		(storage ?? localStorage).setItem(key, JSON.stringify(items));
	} catch {
		// The menu still works in memory when storage is unavailable.
	}
}
