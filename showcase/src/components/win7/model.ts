export const apps = ['explorer', 'reader', 'labs', 'about'] as const;
export type App = (typeof apps)[number];
export type Locale = 'zh' | 'en';
export type Translate = (zh: string, en: string) => string;
export const icons: Record<App, string> = { explorer: '▣', reader: '▤', labs: '⚗', about: '▧' };
export const labels: Record<App, [string, string]> = {
	explorer: ['计算机 · 课程档案', 'Computer · Labwork'],
	reader: ['深入解析', 'Deep Dives'],
	labs: ['实验箱', 'Mini Labs'],
	about: ['关于我 · Readme.txt', 'About · Readme.txt'],
};

export function readPreferences() {
	const root = document.documentElement;
	return { dark: root.classList.contains('theme-dark'), lang: (root.lang === 'en' ? 'en' : 'zh') as Locale };
}
