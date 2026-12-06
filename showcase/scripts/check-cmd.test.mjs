import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	cmdCompletion,
	cmdInputLimit,
	cmdPrompt,
	cmdStats,
	cmdWorkstationLink,
	runCmd,
} from '../src/components/win7/apps/cmd-commands.ts';

const context = {
	t: (_zh, en) => en,
	domains: [
		['cs-fundamentals', '01-计科基础与算法', '01-CS Fundamentals & Algorithms'],
		['systems', '02-系统与底层原理', '02-Systems & Low-level Computing'],
		['software-web', '03-软件工程与Web移动', '03-Software, Web & Mobile'],
		['data-ai', '04-数据与人工智能', '04-Data & AI'],
		['icv', '05-智能网联汽车交叉', '05-Intelligent Connected Vehicles'],
	],
	projects: [
		{ slug: 'operating-system', domain: 'systems', title: 'Embedded OS', url: '/projects/operating-system/' },
		{ slug: 'embedded-systems', domain: 'systems', title: 'Embedded Labs', url: '/projects/embedded-systems/' },
		{ slug: 'ml-practice', domain: 'data-ai', title: 'Titanic', url: '/projects/ml-practice/' },
	],
	articles: [{ slug: 'maze-algorithms', title: 'Maze', url: '/deep-dives/maze-algorithms/' }],
};

test('lists real five directories and resolves local names, IDs, numerical aliases and parent', () => {
	assert.equal(cmdPrompt(null, context), 'D:\\HUAT-Labwork>');
	const initial = runCmd('DiR ', null, context);
	assert.equal(initial.kind, 'text');
	assert.equal(initial.lines.filter((line) => line.startsWith('<DIR>')).length, 5);
	for (const dirname of ['systems', '02', '02-系统与底层原理', '02-Systems & Low-level Computing']) {
		assert.deepEqual(runCmd('cd ' + dirname, null, context), { kind: 'cd', directory: 'systems' });
	}
	assert.deepEqual(runCmd('cd ..', 'systems', context), { kind: 'cd', directory: null });
	const found = runCmd('ls', 'systems', context);
	assert.ok(found.lines.includes('operating-system  Embedded OS'));
	assert.ok(!found.lines.some((line) => line.includes('ml-practice')));
	assert.match(runCmd('cd /var/tmp', null, context).lines[0], /directory not found/i);
	const tree = runCmd('tree', 'systems', context).lines.join('\n');
	assert.match(tree, /\+-- 02-Systems/);
	assert.match(tree, /\\-- 05-Intelligent Connected Vehicles/);
	assert.match(tree, /ml-practice  Titanic/);
});

test('only known virtual apps and exact archive slugs can open', () => {
	const project = runCmd('open operating-system', null, context);
	assert.deepEqual(project, { kind: 'open', target: { id: 'explorer', slug: 'operating-system' } });
	const article = runCmd('Open maze-algorithms', null, context);
	assert.deepEqual(article, { kind: 'open', target: { id: 'reader', slug: 'maze-algorithms' } });
	for (const id of ['labs', 'games', 'traffic', 'paint', 'about']) {
		assert.deepEqual(runCmd('open ' + id, null, context), { kind: 'open', target: { id } });
	}
	for (const command of [
		'open https://example.invalid/',
		'open javascript:alert(1)',
		'open operating-system && exit',
		'open ../operating-system',
		'open <img src=x onerror=alert(1)>',
		'open constructor',
		'rm -rf .',
	]) {
		assert.equal(runCmd(command, null, context).kind, 'text');
	}
	assert.match(runCmd('a'.repeat(cmdInputLimit + 1), null, context).lines[0], /too long/);
});

test('completion is limited to the command whitelist and catalog entries', () => {
	assert.equal(cmdCompletion('sys', context).value, 'systeminfo ');
	assert.equal(cmdCompletion('open oper', context).value, 'open operating-system');
	assert.equal(cmdCompletion('open maz', context).value, 'open maze-algorithms');
	assert.equal(cmdCompletion('cd s', context).value, 'cd s');
	assert.deepEqual(cmdCompletion('cd s', context).matches, ['software-web', 'systems']);
	assert.equal(cmdCompletion('ping ker', context).value, 'ping kerwin-lab-os');
	assert.equal(cmdCompletion('open https://', context), null);
});

test('only the workstation host is recognized for simulated ping and safe link', () => {
	assert.deepEqual(runCmd('ping kerwin-lab-os', null, context), { kind: 'ping' });
	for (const input of ['ping example.invalid', 'ping kerwin-lab-os -t', 'ping kerwin-lab-os; help']) {
		assert.equal(runCmd(input, null, context).kind, 'text');
	}
	const href = 'https://zhangjszs.github.io/kerwin-lab-os/';
	assert.equal(cmdWorkstationLink(href), href);
	for (const bad of [
		href + '?a=bad',
		'http://zhangjszs.github.io/kerwin-lab-os/',
		'javascript:alert(1)',
		'https://zhangjszs.github.io.evil.invalid/kerwin-lab-os/',
		'https://foo@zhangjszs.github.io/kerwin-lab-os/',
	]) {
		assert.equal(cmdWorkstationLink(bad), null);
	}
});

test('stats shows only top three known labels and discloses data source', () => {
	assert.deepEqual(runCmd('stats', null, context), { kind: 'stats' });
	const stats = {
		mode: 'local',
		totalViews: 23,
		todayViews: 5,
		daily: [],
		topPages: [
			{ path: '/projects/operating-system/', views: 10 },
			{ path: '/', views: 8 },
			{ path: '/deep-dives/maze-algorithms/', views: 4 },
			{ path: '/about/', views: 1 },
		],
	};
	const lines = cmdStats(stats, context);
	assert.deepEqual(lines.slice(3), ['1. Embedded OS  10', '2. Home  8', '3. Maze  4']);
	assert.match(lines[0], /local browser/);
	assert.match(lines[1], /23.*5/);
	assert.match(cmdStats({ ...stats, mode: 'cloud' }, context)[0], /site-wide cloud/);
});

test('helper lists all usages and control commands return non-shell actions', () => {
	const help = runCmd('help', null, context).lines.join('\n');
	for (const command of [
		'help',
		'dir / ls',
		'cd',
		'tree',
		'open',
		'stats',
		'ping kerwin-lab-os',
		'systeminfo',
		'cls / clear',
		'exit',
	]) {
		assert.ok(help.includes(command));
	}
	for (const command of ['cls', 'clear']) assert.deepEqual(runCmd(command, null, context), { kind: 'clear' });
	assert.deepEqual(runCmd('exit', null, context), { kind: 'close' });
	assert.match(runCmd('systeminfo', null, context).lines.join('\n'), /HUAT-PC042.*\n.*\n.*\nAstro 7/);
});
