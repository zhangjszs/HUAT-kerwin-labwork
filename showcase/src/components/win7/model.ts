export const apps = ['explorer', 'reader', 'labs', 'about'] as const;
export type App =
	| (typeof apps)[number]
	| 'system'
	| 'traffic'
	| 'games'
	| 'cmd'
	| 'paint'
	| 'editor'
	| 'calc'
	| 'recycle';
export type WindowState = {
	id: App;
	x: number;
	y: number;
	/** Optional workspace percentages retained when maximizing and restoring. */
	width?: number;
	height?: number;
	minimized: boolean;
	maximized: boolean;
};
export const workstationLabel = [
	'切换到现代 Ubuntu 工作站（Kerwin Lab OS）',
	'Switch to Modern Ubuntu Workstation (Kerwin Lab OS)',
] as const;
export const gameIds = ['minesweeper', 'solitaire', 'pairs'] as const;
export type GameId = (typeof gameIds)[number];
export const gameLabels: Record<GameId, [string, string]> = {
	minesweeper: ['扫雷', 'Minesweeper'],
	solitaire: ['纸牌接龙', 'Solitaire'],
	pairs: ['机房翻牌配对', 'Purble Pairs'],
};
export type Locale = 'zh' | 'en';
export type Translate = (zh: string, en: string) => string;
export const labels: Record<App, [string, string]> = {
	editor: ['新建记事本', 'New Notepad'],
	calc: ['计算器', 'Calculator'],
	recycle: ['回收站', 'Recycle Bin'],
	games: ['游戏', 'Games'],
	cmd: ['命令提示符', 'Command Prompt'],
	paint: ['画图', 'Paint'],
	traffic: ['机房流量监控', 'Lab Traffic Monitor'],
	system: ['系统属性', 'System Properties'],
	explorer: ['计算机 · 课程档案', 'Computer · Labwork'],
	reader: ['深入解析', 'Deep Dives'],
	labs: ['实验箱', 'Mini Labs'],
	about: ['关于我 · Readme.txt', 'About · Readme.txt'],
};

export function readPreferences() {
	const root = document.documentElement;
	return { dark: root.classList.contains('theme-dark'), lang: (root.lang === 'en' ? 'en' : 'zh') as Locale };
}
