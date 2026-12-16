import { makeLabEntries, rankSearch } from '../../../lib/knowledge-search.mjs';
import type { LabworkManifest } from '../../../lib/labwork-manifest';
import type { Locale } from '../model';

export const domains = [
	['cs-fundamentals', '01-计科基础与算法', '01-CS Fundamentals & Algorithms'],
	['systems', '02-系统与底层原理', '02-Systems & Low-level Computing'],
	['software-web', '03-软件工程与Web移动', '03-Software, Web & Mobile'],
	['data-ai', '04-数据与人工智能', '04-Data & AI'],
	['icv', '05-智能网联汽车交叉', '05-Intelligent Connected Vehicles'],
] as const;

const types = [
	['course-design', '课程设计', 'Course design'],
	['lab-series', '实验合集', 'Lab series'],
	['case-study', '综合案例', 'Case study'],
	['deep-dive', '深入解析', 'Deep dive'],
	['materials', '课程资料', 'Course materials'],
] as const;

export const modes = [
	['domain', '按学科目录', 'By subject'],
	['type', '按项目性质', 'By project type'],
	['time', '按时间线', 'By timeline'],
] as const;

export type ExplorerMode = (typeof modes)[number][0];
type Project = LabworkManifest['projects'][number];
type Article = LabworkManifest['articles'][number];
export type Entry = { kind: 'project'; key: string; item: Project } | { kind: 'article'; key: string; item: Article };
export type Folder = { id: string; name: string; entries: Entry[] };

export function entryType(entry: Entry, lang: Locale) {
	const id = entry.kind === 'article' ? 'deep-dive' : entry.item.courseType;
	const type = types.find(([key]) => key === id);
	return type ? type[lang === 'zh' ? 1 : 2] : lang === 'zh' ? '未分类' : 'Unclassified';
}

export function entryTech(entry: Entry): string[] {
	return entry.kind === 'project' ? entry.item.tech : entry.item.tags;
}

function timeGroup(entry: Entry) {
	const term = entry.kind === 'project' ? entry.item.term?.trim() : undefined;
	return term || entry.item.date?.match(/^\d{4}/)?.[0] || '';
}

export function sourceFolders(manifest: LabworkManifest, mode: ExplorerMode, lang: Locale): Folder[] {
	const corpus: Entry[] = [
		...manifest.projects.map((item) => ({ item, key: 'project:' + item.slug, kind: 'project' as const })),
		...(mode === 'domain'
			? []
			: manifest.articles.map((item) => ({ item, key: 'article:' + item.slug, kind: 'article' as const }))),
	];
	const labelIndex = lang === 'zh' ? 1 : 2;
	const noGroup = lang === 'zh' ? '未分类' : 'Unclassified';
	const folderDefinitions = mode === 'domain' ? domains : types;
	const groups: Folder[] =
		mode !== 'time' ? folderDefinitions.map((def) => ({ id: def[0], name: def[labelIndex], entries: [] })) : [];
	const indexed = new Map(groups.map((group) => [group.id, group]));
	for (const entry of corpus) {
		const id =
			mode === 'domain'
				? (entry.kind === 'project' ? entry.item.domain : undefined) || ''
				: mode === 'type'
					? (entry.kind === 'project' ? entry.item.courseType : 'deep-dive') || ''
					: timeGroup(entry);
		const folder = indexed.get(id) ?? {
			id,
			name: id || (mode === 'time' ? (lang === 'zh' ? '未注明时间' : 'Undated') : noGroup),
			entries: [],
		};
		if (!indexed.has(id)) indexed.set(id, folder);
		folder.entries.push(entry);
	}
	const result = [...indexed.values()];
	if (mode === 'time') {
		result.sort((a, b) => {
			if (!a.id || !b.id) return Number(!a.id) - Number(!b.id);
			const year = (s: string) => Number(s.match(/^\d{4}/)?.[0] ?? 0);
			const season = (s: string) => (/秋|fall|autumn/i.test(s) ? 2 : /春|spring/i.test(s) ? 1 : 0);
			return (
				year(b.id) - year(a.id) || season(b.id) - season(a.id) || b.name.localeCompare(a.name, lang, { numeric: true })
			);
		});
	}
	return result;
}

export type Column = 'name' | 'type' | 'tech' | 'difficulty' | 'date';
const difficultyOrder = ['入门', '进阶', '深度'];
const difficultyEn: Record<string, string> = { 入门: 'Beginner', 进阶: 'Intermediate', 深度: 'Advanced' };

export function entryDifficulty(entry: Entry, lang: Locale) {
	const difficulty = entry.kind === 'project' ? entry.item.difficulty : undefined;
	if (!difficulty) return undefined;
	return lang === 'en' ? (difficultyEn[difficulty] ?? difficulty) : difficulty;
}

export function sortEntries(entries: Entry[], column: Column, reverse: boolean, lang: Locale) {
	const byName = (a: Entry, b: Entry) =>
		a.item.title.localeCompare(b.item.title, lang, { numeric: true }) || a.key.localeCompare(b.key);
	return [...entries].sort((a, b) => {
		const val = (entry: Entry) => {
			switch (column) {
				case 'name':
					return entry.item.title;
				case 'type':
					return entryType(entry, lang);
				case 'tech':
					return entryTech(entry).join(' ');
				case 'difficulty': {
					const rank =
						entry.kind === 'project' && entry.item.difficulty ? difficultyOrder.indexOf(entry.item.difficulty) : -1;
					return rank < 0 ? '' : String(rank);
				}
				case 'date':
					return entry.item.date || (entry.kind === 'project' ? entry.item.term : undefined) || '';
			}
		};
		const l = val(a);
		const r = val(b);
		if (!l || !r) return Number(!l) - Number(!r) || byName(a, b);
		return l.localeCompare(r, lang, { numeric: true }) * (reverse ? -1 : 1) || byName(a, b);
	});
}

export function filterEntry(entry: Entry, query: string, tech: string, lang: Locale) {
	if (tech && (entry.kind !== 'project' || !entry.item.tech.includes(tech))) return false;
	const keywords = [
		entry.item.slug,
		entry.item.description.zh,
		entry.item.description.en,
		...entry.item.tags,
		...entryTech(entry),
		...(entry.kind === 'project'
			? [entry.item.courseTitle.zh, entry.item.courseTitle.en, ...entry.item.keywords]
			: []),
	];
	if (!query.trim()) return true;
	const course = { text: entry.item.title, keywords };
	const labs = entry.kind === 'project'
		? makeLabEntries([entry.item], (zh, en) => (lang === 'zh' ? zh : en))
		: [];
	return rankSearch([course, ...labs], query, 1).length > 0;
}
