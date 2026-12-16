import type { LabworkManifest } from '../../lib/labwork-manifest';
import { apps, gameIds, gameLabels, labels, type App, type GameId, type Translate } from './model';

export const desktopApps = [
	...apps,
	'traffic',
	'system',
	'games',
	'cmd',
	'paint',
	'editor',
	'calc',
	'recycle',
] as const;
export const labTabs = ['maze', 'red', 'schedule'] as const;
export type LabTab = (typeof labTabs)[number];
export type DesktopTarget =
	| { id: 'explorer' | 'reader'; slug?: string }
	| { id: 'labs'; tab?: LabTab }
	| { id: 'games'; game?: GameId }
	| { id: 'about' | 'traffic' | 'system' | 'cmd' | 'paint' | 'editor' | 'calc' | 'recycle' };

export function desktopTarget(params: URLSearchParams, manifest: LabworkManifest): DesktopTarget | null {
	if (params.get('mode') === 'classic') return null;
	const slug = params.get('open');
	if (slug) {
		if (manifest.projects.some((p) => p.slug === slug)) return { id: 'explorer', slug };
		if (manifest.articles.some((a) => a.slug === slug)) return { id: 'reader', slug };
	}
	const id = desktopApps.find((app) => app === params.get('app'));
	if (!id) return null;
	if (id === 'labs') return { id, tab: labTabs.find((tab) => tab === params.get('tab')) };
	if (id === 'games') return { id, game: gameIds.find((game) => game === params.get('game')) };
	return { id };
}

type SearchEntry = { target: DesktopTarget; text: string; category: string; keywords: string[] };
const appAliases: Record<App, string[]> = {
	explorer: ['项目', '浏览', '资源管理器', 'projects', 'files', 'explorer'],
	reader: ['文章', '专题', '阅读', 'article', 'documents', 'reader'],
	labs: ['实验', 'labs', 'simulation'],
	about: ['个人简介', '关于', 'about'],
	system: ['系统', '电脑属性', 'system info', 'control panel'],
	games: ['游戏中心', 'games', 'game center'],
	cmd: ['cmd', 'cmd.exe', '终端', '命令', 'terminal'],
	editor: ['记事本', '文本', 'notepad', 'editor', 'text'],
	calc: ['计算器', 'calc', 'programmer', '程序员'],
	recycle: ['回收站', '垃圾桶', 'trash', 'recycle'],
	paint: ['画图', 'paint', '画板'],
	traffic: ['流量', '统计', '访客', '联网', 'traffic', 'network', 'stats'],
};

const normalize = (text: string) =>
	text
		.normalize('NFKD')
		.toLowerCase()
		.replace(/\p{M}+/gu, '')
		.trim();

export function desktopSearchIndex(manifest: LabworkManifest, t: Translate) {
	const program = t('程序', 'Program');
	const experiment = t('互动实验', 'Experiment');
	const labItems: { tab: LabTab; text: string; keywords: string[] }[] = [
		{ tab: 'maze', text: t('迷宫寻路', 'Maze pathfinding'), keywords: ['迷宫', '寻路', 'A*', 'BFS', 'DFS', 'maze'] },
		{
			tab: 'red',
			text: t('RED 队列', 'RED queue'),
			keywords: ['RED', '随机早期检测', '拥塞控制', '网络队列', 'congestion'],
		},
		{
			tab: 'schedule',
			text: t('进程调度', 'OS scheduling'),
			keywords: ['调度', 'FCFS', 'SJF', 'RR', 'Gantt', 'scheduling'],
		},
	];
	const gameKeywords: Record<GameId, string[]> = {
		minesweeper: ['扫雷', 'minesweeper', 'mines'],
		solitaire: ['纸牌', '纸牌接龙', 'solitaire', 'klondike'],
		pairs: ['配对', '翻牌', 'pairs', 'purble'],
	};
	const entries: SearchEntry[] = [
		...desktopApps.map((id) => ({
			target: { id },
			text: t(...labels[id]),
			category: program,
			keywords: appAliases[id],
		})),
		...gameIds.map((game) => ({
			target: { id: 'games' as const, game },
			text: t(...gameLabels[game]),
			category: t('游戏', 'Game'),
			keywords: gameKeywords[game],
		})),
		...labItems.map(({ tab, text, keywords }) => ({
			target: { id: 'labs' as const, tab },
			text,
			category: experiment,
			keywords,
		})),
		...manifest.projects.map((p) => ({
			target: { id: 'explorer' as const, slug: p.slug },
			text: p.title,
			category: t('课程项目', 'Course project'),
			keywords: [
			p.slug,
			p.courseTitle.zh,
			p.courseTitle.en,
			...p.keywords,
			...p.tags,
			...p.tech,
			p.description.zh,
			p.description.en,
		],
		})),
		...manifest.articles.map((a) => ({
			target: { id: 'reader' as const, slug: a.slug },
			text: a.title,
			category: t('深入解析', 'Deep dive'),
			keywords: [a.slug, ...a.tags, a.description.zh, a.description.en],
		})),
	];
	return entries.map((entry) => ({
		...entry,
		fields: [entry.text, ...entry.keywords].map(normalize),
	}));
}

function matchScore(word: string, field: string, title: boolean) {
	if (field === word) return title ? 12 : 10;
	// Match short ASCII acronyms as token prefixes, so RED does not match "prepared".
	if (/^[a-z]{1,3}$/.test(word))
		return field.split(/[^a-z0-9]+/).some((token) => token.startsWith(word)) ? (title ? 8 : 4) : 0;
	if (field.startsWith(word)) return title ? 8 : 5;
	if (field.includes(word)) return title ? 6 : 3;
	// Permit abbreviated program/file names, but not single-character fuzzy hits.
	if (title && word.length >= 3) {
		let start = 0;
		for (const char of word) {
			start = field.indexOf(char, start) + 1;
			if (!start) return 0;
		}
		return 1;
	}
	return 0;
}

export function searchDesktop(index: ReturnType<typeof desktopSearchIndex>, query: string) {
	const words = normalize(query).split(/\s+/).filter(Boolean);
	if (!words.length) return [];
	return index
		.flatMap((entry) => {
			const scores = words.map((word) => Math.max(...entry.fields.map((f, i) => matchScore(word, f, i === 0))));
			return scores.every(Boolean) ? [{ entry, score: scores.reduce((sum, value) => sum + value, 0) }] : [];
		})
		.sort((left, right) => right.score - left.score)
		.slice(0, 8)
		.map(({ entry }) => entry);
}
