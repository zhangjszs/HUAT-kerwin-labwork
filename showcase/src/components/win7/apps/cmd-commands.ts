import type { DesktopTarget } from '../desktop-target';
import type { Translate } from '../model';
import type { TrafficStats } from '../../../lib/stats';

export const cmdRoot = 'D:\\HUAT-Labwork';
export const cmdInputLimit = 180;
export const cmdLineLimit = 180;

export type CmdDirectory = readonly [id: string, zh: string, en: string];
export type CmdBook = { slug: string; title: string; url: string };
export type CmdContext = {
	t: Translate;
	domains: readonly CmdDirectory[];
	projects: readonly (CmdBook & { domain?: string })[];
	articles: readonly CmdBook[];
};

export type CmdAction =
	| { kind: 'text'; lines: string[] }
	| { kind: 'cd'; directory: string | null }
	| { kind: 'open'; target: DesktopTarget }
	| { kind: 'clear' | 'close' | 'stats' | 'ping' };

const usage: readonly [name: string, syntax: string, zh: string, en: string][] = [
	['help', 'help', '显示所有命令', 'List all commands'],
	['dir', 'dir / ls', '列出当前目录', 'List the current directory'],
	['cd', 'cd <目录|..>', '进入目录或返回上一级', 'Move to a directory or go up'],
	['tree', 'tree', '显示所有项目的目录树', 'Show the tree of course projects'],
	['open', 'open <slug|labs|games|traffic|paint|about>', '打开档案或应用', 'Open an archive or app'],
	['stats', 'stats', '查询当前访问统计', 'Show current visit counts'],
	[
		'ping',
		'ping kerwin-lab-os',
		'模拟连通测试并显示现代工作站入口',
		'Simulate replies and show the modern workstation link',
	],
	['systeminfo', 'systeminfo', '显示机房工作站信息', 'Show workstation details'],
	['cls', 'cls / clear', '清空屏幕', 'Clear the screen'],
	['exit', 'exit', '关闭命令提示符', 'Close Command Prompt'],
];

export const cmdNames = [...usage.map(([name]) => name), 'ls', 'clear'];
const aliases = ['labs', 'games', 'traffic', 'paint', 'about'] as const;

export function cmdPrompt(directory: string | null, context: CmdContext) {
	const folder = context.domains.find(([id]) => id === directory);
	return folder ? `${cmdRoot}\\${context.t(folder[1], folder[2])}>` : `${cmdRoot}>`;
}

function projectsOf(directory: string | null, context: CmdContext) {
	return context.projects
		.filter((project) => project.domain === directory)
		.slice()
		.sort((a, b) => a.slug.localeCompare(b.slug));
}

function commandTree(context: CmdContext) {
	const buckets = context.domains.map(([id, zh, en]) => ({
		name: context.t(zh, en),
		projects: projectsOf(id, context),
	}));
	const remaining = context.projects.filter((project) => !context.domains.some(([id]) => id === project.domain));
	if (remaining.length) buckets.push({ name: context.t('未分类', 'Unclassified'), projects: remaining });
	return [
		cmdRoot,
		...buckets.flatMap(({ name, projects }, i) => {
			const last = i === buckets.length - 1;
			return [
				`${last ? '\\' : '+'}-- ${name}`,
				...projects.map(
					({ slug, title }, j) => `${last ? ' ' : '|'}   ${j === projects.length - 1 ? '\\' : '+'}-- ${slug}  ${title}`
				),
			];
		}),
	];
}

export function runCmd(input: string, directory: string | null, context: CmdContext): CmdAction {
	const { t } = context;
	const text = (...lines: string[]): CmdAction => ({ kind: 'text', lines });
	const normalized = input.trim();
	if (!normalized) return text();
	if (normalized.length > cmdInputLimit) return text(t('命令过长。', 'Command is too long.'));
	const [name, ...words] = normalized.split(/\s+/);
	const command = name.toLowerCase();
	const argument = words.join(' ');
	const value = argument.toLowerCase();
	const wrongUsage = (syntax: string) => text(t(`用法：${syntax}`, `Usage: ${syntax}`));
	switch (command) {
		case 'help':
			return argument
				? wrongUsage('help')
				: text(
						...usage.flatMap(([, syntax, zh, en]) => [
							t(syntax, syntax.replace('<目录|..>', '<folder|..>')),
							`  ${t(zh, en)}`,
						])
					);
		case 'dir':
		case 'ls': {
			if (argument) return wrongUsage(command);
			const heading = cmdPrompt(directory, context).slice(0, -1);
			const content = projectsOf(directory, context);
			return directory === null
				? text(heading, ...context.domains.map(([id, zh, en]) => `<DIR>  ${t(zh, en)}  [${id}]`))
				: text(
						heading,
						...content.map(({ slug, title }) => `${slug}  ${title}`),
						...(!content.length ? [t('没有课程项目。', 'No course projects.')] : [])
					);
		}
		case 'cd': {
			if (!argument) return text(cmdPrompt(directory, context).slice(0, -1));
			if (['..', '\\', '/', cmdRoot.toLowerCase(), cmdRoot.toLowerCase() + '\\'].includes(value)) {
				return { kind: 'cd', directory: null };
			}
			const folder = context.domains.find(([id, zh, en]) =>
				[id, zh, en, zh.slice(0, 2)].some((name) => name.toLowerCase() === value)
			);
			return folder
				? { kind: 'cd', directory: folder[0] }
				: text(t(`目录不存在：${argument}`, `Directory not found: ${argument}`));
		}
		case 'tree':
			return argument ? wrongUsage('tree') : text(...commandTree(context));
		case 'open': {
			if (!argument) return wrongUsage('open <slug|labs|games|traffic|paint|about>');
			const alias = aliases.find((item) => item === value);
			if (alias) return { kind: 'open', target: { id: alias } };
			const project = context.projects.find((item) => item.slug === value);
			if (project) return { kind: 'open', target: { id: 'explorer', slug: project.slug } };
			const article = context.articles.find((item) => item.slug === value);
			if (article) return { kind: 'open', target: { id: 'reader', slug: article.slug } };
			return text(t(`找不到档案或应用：${argument}`, `Archive or app not found: ${argument}`));
		}
		case 'stats':
			return argument ? wrongUsage('stats') : { kind: 'stats' };
		case 'ping':
			return value === 'kerwin-lab-os' ? { kind: 'ping' } : wrongUsage('ping kerwin-lab-os');
		case 'systeminfo':
			return argument
				? wrongUsage('systeminfo')
				: text(
						'HUAT-PC042 · HUAT LabOS 6.1.7601',
						t('场景：2010 年中国大学计算机实验室', 'Setting: a Chinese university computer lab, circa 2010'),
						t('界面：Windows 7 Aero 风格 · 浏览器模拟', 'Interface: Windows 7 Aero style · browser simulation'),
						'Astro 7 · React 19 · Three.js (Procedural CRT)',
						t(
							`课程项目：${context.projects.length}；深入解析：${context.articles.length}`,
							`Course projects: ${context.projects.length}; deep dives: ${context.articles.length}`
						)
					);
		case 'cls':
		case 'clear':
			return argument ? wrongUsage(command) : { kind: 'clear' };
		case 'exit':
			return argument ? wrongUsage('exit') : { kind: 'close' };
		default:
			return text(t(`未知命令：${name}。输入 help 查看帮助。`, `Unknown command: ${name}. Type help for usage.`));
	}
}

export function cmdCompletion(input: string, context: CmdContext) {
	const normalized = input.trimStart();
	const command = normalized.match(/^([^\s]+)\s+([\s\S]*)$/);
	let choices: string[];
	let prefix: string;
	let head = '';
	if (!command) {
		choices = cmdNames;
		prefix = normalized.toLowerCase();
	} else {
		const [, verb, part] = command;
		head = `${verb} `;
		prefix = part.toLowerCase();
		switch (verb.toLowerCase()) {
			case 'open':
				choices = [
					...new Set([
						...aliases,
						...context.projects.map(({ slug }) => slug),
						...context.articles.map(({ slug }) => slug),
					]),
				];
				break;
			case 'cd':
				choices = ['..', ...context.domains.map(([id]) => id)];
				break;
			case 'ping':
				choices = ['kerwin-lab-os'];
				break;
			default:
				return null;
		}
	}
	const matches = choices.filter((item) => item.startsWith(prefix)).sort();
	if (!matches.length) return null;
	if (matches.length === 1) return { value: `${head}${matches[0]}${command ? '' : ' '}`, matches };
	let common = matches[0];
	for (const match of matches.slice(1)) {
		while (!match.startsWith(common)) common = common.slice(0, -1);
	}
	return { value: head + common, matches };
}

export function cmdStats(stats: TrafficStats, { t, projects, articles }: CmdContext) {
	const locale = t('zh-CN', 'en');
	const names = new Map([
		['/', t('首页', 'Home')],
		['/about/', t('关于我', 'About')],
		['/projects/', t('课程项目', 'Course projects')],
		['/deep-dives/', t('深入解析', 'Deep dives')],
		...[...projects, ...articles].map(({ url, title }) => [url, title] as const),
	]);
	const total = stats.totalViews.toLocaleString(locale);
	const today = stats.todayViews.toLocaleString(locale);
	return [
		stats.mode === 'cloud'
			? t('数据源：全站云端', 'Source: site-wide cloud')
			: t('数据源：本地浏览器', 'Source: local browser'),
		t(`总访问：${total} · 今日访问：${today}`, `Total visits: ${total} · Today: ${today}`),
		...(stats.topPages.length
			? [
					t('热门页面（前 3 名）：', 'Top pages (up to 3):'),
					...stats.topPages
						.slice(0, 3)
						.map(({ path, views }, i) => `${i + 1}. ${names.get(path) ?? path}  ${views.toLocaleString(locale)}`),
				]
			: [t('暂无热门页面。', 'No page rankings yet.')]),
	];
}

export function cmdWorkstationLink(configured: string) {
	const canonical = 'https://zhangjszs.github.io/kerwin-lab-os/';
	try {
		return new URL(configured).href === canonical ? canonical : null;
	} catch {
		return null;
	}
}
