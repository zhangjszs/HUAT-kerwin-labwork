import { knowledgeAliases } from './knowledge-search.mjs';

// Explicit learning relationships: archived topic coverage is not execution evidence.
const topics = [
	['sorting', '排序', 'Sorting', 'data-structures', 'sort-408', ['data-structures:sort'], []],
	[
		'binary-search',
		'折半查找',
		'Binary search',
		'data-structures',
		'binary-search-408',
		['data-structures:search'],
		[],
	],
	['stack', '栈与括号匹配', 'Stacks and brackets', 'data-structures', 'stack-408', ['data-structures:stack-queue'], []],
	[
		'tree-traversal',
		'二叉树遍历',
		'Tree traversal',
		'data-structures',
		'tree-408',
		['data-structures:binary-tree'],
		['stack'],
	],
	[
		'graph-search',
		'图搜索',
		'Graph search',
		'data-structures',
		'graph-408',
		[
			'data-structures:graphs',
			'data-structures-course-design:search-engines',
			'data-structures-course-design:python-astar',
		],
		[],
	],
	[
		'alu',
		'补码与运算器',
		'Two’s complement and ALU',
		'computer-organization',
		'alu-408',
		['computer-organization:alu'],
		[],
	],
	['cache', 'Cache 映射与替换', 'Cache mapping and replacement', 'computer-organization', 'cache-408', [], []],
	['pipeline', '指令流水线', 'Instruction pipeline', 'computer-organization', 'pipeline-408', [], []],
	['hamming', '海明码', 'Hamming code', 'computer-organization', 'hamming-408', [], []],
	['float', 'IEEE 754 浮点数', 'IEEE 754 floating point', 'computer-organization', 'float-408', [], []],
	[
		'page-replacement',
		'页面置换',
		'Page replacement',
		'operating-system',
		'pages-408',
		['operating-system:lab-5'],
		['paging'],
	],
	['banker', '银行家算法', 'Banker safety', 'operating-system', 'banker-408', [], []],
	['disk', '磁盘调度', 'Disk scheduling', 'operating-system', 'disk-408', [], []],
	[
		'partition',
		'动态分区管理',
		'Dynamic partition allocation',
		'operating-system',
		'partition-408',
		['operating-system:lab-5'],
		[],
	],
	[
		'paging',
		'页式地址转换',
		'Paged address translation',
		'operating-system',
		'paging-408',
		['operating-system:lab-5'],
		[],
	],
	['crc', 'CRC', 'CRC', 'computer-network', 'crc-408', [], []],
	['subnet', 'IPv4 子网划分', 'IPv4 subnetting', 'computer-network', 'subnet-408', ['computer-network:router'], []],
	[
		'routing',
		'最长前缀匹配',
		'Longest prefix matching',
		'computer-network',
		'routing-408',
		['computer-network:static-route'],
		['subnet'],
	],
	['gbn', 'GBN 滑动窗口', 'Go-back-N', 'computer-network', 'gbn-408', [], []],
	['delay', '存储转发时延', 'Store-and-forward delay', 'computer-network', 'delay-408', [], []],
	[
		'maze',
		'迷宫寻路',
		'Maze pathfinding',
		'data-structures-course-design',
		'maze',
		['data-structures-course-design:search-engines', 'data-structures-course-design:python-astar'],
		['graph-search'],
	],
	[
		'red',
		'RED 队列管理',
		'RED queue management',
		'computer-network',
		'red',
		['computer-network:red-ared', 'computer-network:red-shape', 'computer-network:red-queue'],
		[],
	],
	['schedule', 'CPU 进程调度', 'CPU scheduling', 'operating-system', 'schedule', ['operating-system:lab-4'], []],
];

const evidence = 'https://github.com/zhangjszs/kerwin-lab-os/blob/3c8e50a4469b6a2b1dc0a9b4ba79375abc01dc69/README.md';
const workstation = 'https://zhangjszs.github.io/kerwin-lab-os/';
const engineering = [
	['physvis', 'PhysVis', 'physvis', 'Scientific visualization'],
	['ros2', 'ROS2-LTS-Final', 'ros2', 'Robotics project'],
	['perception', 'Driving Perception', 'perception', 'Procedural perception teaching model'],
	['workstation', 'Kerwin Lab OS', '', 'Engineering desktop'],
];

export function buildKnowledgeGraph(manifest, experiments) {
	const nodes = new Map(),
		edges = new Map();
	const add = (node) => {
		if (nodes.has(node.id)) throw new Error('Duplicate graph node: ' + node.id);
		nodes.set(node.id, node);
	};
	const connect = (from, to, type, note = '') => {
		if (from === to || !nodes.has(from) || !nodes.has(to))
			throw new Error('Invalid graph relation: ' + from + ' → ' + to);
		const key = from + '|' + type + '|' + to;
		if (edges.has(key)) throw new Error('Duplicate graph relation: ' + key);
		edges.set(key, { from, to, type, note });
	};
	const courseId = (id) => 'course:' + id;
	const labId = (id) => 'archive:' + id;
	const simId = (id) => 'simulation:' + id;
	const conceptId = (id) => 'concept:' + id;
	const projects = new Map();
	for (const p of manifest.projects) {
		projects.set(p.slug, p);
		add({
			id: courseId(p.courseId),
			kind: 'course',
			title: p.courseTitle.zh,
			en: p.courseTitle.en,
			course: p.courseId,
			url: p.url,
			aliases: p.keywords ?? [],
		});
		for (const lab of p.subLabs ?? []) {
			const id = p.courseId + ':' + lab.id;
			add({
				id: labId(id),
				kind: 'archive',
				title: lab.title,
				en: '',
				course: p.courseId,
				url: p.url + '#lab-' + lab.id,
				aliases: knowledgeAliases[id] ?? [],
			});
			connect(courseId(p.courseId), labId(id), 'contains');
		}
	}
	for (const a of manifest.articles) {
		add({
			id: 'article:' + a.slug,
			kind: 'article',
			title: a.title,
			en: '',
			course: '',
			url: a.url,
			aliases: a.tags ?? [],
		});
		if (a.relatedProject) {
			const p = projects.get(a.relatedProject);
			if (!p) throw new Error('Unknown related project: ' + a.relatedProject);
			connect(courseId(p.courseId), 'article:' + a.slug, 'documents');
		}
	}
	for (const e of experiments) {
		add({
			id: simId(e.id),
			kind: 'simulation',
			title: e.zh,
			en: e.en,
			course: e.course,
			url: '/?app=labs&tab=core408&experiment=' + encodeURIComponent(e.id),
			aliases: [],
		});
		connect(courseId(e.course), simId(e.id), 'teaches');
	}
	for (const [id, title, en, course] of [
		['maze', '迷宫寻路', 'Maze pathfinding', 'data-structures-course-design'],
		['red', 'RED 队列', 'RED queue', 'computer-network'],
		['schedule', '进程调度', 'CPU scheduling', 'operating-system'],
	]) {
		add({ id: simId(id), kind: 'simulation', title, en, course, url: '/?app=labs&tab=' + id, aliases: [] });
		connect(courseId(course), simId(id), 'teaches');
	}
	const covered = new Set();
	for (const [id, title, en, course, sim, archives] of topics) {
		const aliases = [...new Set(archives.flatMap((a) => knowledgeAliases[a] ?? []))];
		add({
			id: conceptId(id),
			kind: 'concept',
			title,
			en,
			course,
			url: '/knowledge/#' + encodeURIComponent(conceptId(id)),
			aliases,
		});
		connect(courseId(course), conceptId(id), 'covers');
		connect(conceptId(id), simId(sim), 'demonstrated-by');
		for (const a of archives) {
			covered.add(a);
			connect(conceptId(id), labId(a), 'documented-by');
		}
	}
	for (const [archive, aliases] of Object.entries(knowledgeAliases)) {
		if (covered.has(archive)) continue;
		const node = nodes.get(labId(archive));
		if (!node) throw new Error('Unresolved alias archive: ' + archive);
		const id = conceptId('archive-' + archive);
		add({
			id,
			kind: 'concept',
			title: node.title,
			en: '',
			course: node.course,
			url: '/knowledge/#' + encodeURIComponent(id),
			aliases,
		});
		connect(courseId(node.course), id, 'covers');
		connect(id, node.id, 'documented-by');
	}
	for (const [id, , , , , , prerequisites] of topics)
		for (const prerequisite of prerequisites) connect(conceptId(prerequisite), conceptId(id), 'prerequisite');
	connect(
		conceptId('cache'),
		conceptId('page-replacement'),
		'related',
		'Both involve replacement policies; hardware cache and virtual memory have distinct semantics.'
	);
	connect(conceptId('crc'), conceptId('hamming'), 'related', 'Error detection versus single-error correction.');
	connect(
		conceptId('pipeline'),
		conceptId('delay'),
		'related',
		'Pipelined throughput is a shared reasoning pattern, not identical timing.'
	);
	connect(conceptId('maze'), 'article:maze-algorithms', 'documented-by');
	connect(conceptId('red'), 'article:red-congestion-control', 'documented-by');
	for (const [id, title, app, en] of engineering) {
		add({
			id: 'engineering:' + id,
			kind: 'engineering',
			title,
			en,
			course: '',
			url: workstation + (app ? '?open=' + app : ''),
			aliases: [],
			evidence,
		});
	}
	for (const [topic, project, note] of [
		['maze', 'perception', '学习迁移：图搜索与规划问题；不声称该演示使用同一寻路算法。'],
		['graph-search', 'ros2', '学习迁移：图遍历与机器人路径规划的基础联系。'],
		['schedule', 'ros2', '学习迁移：调度、并发与机器人任务组织；不是 ROS 执行器实现证明。'],
		['pipeline', 'physvis', '学习迁移：分阶段计算与可视化；不是 CPU 流水线的直接实现。'],
		['delay', 'ros2', '学习迁移：传输时延与系统通信预算。'],
		['maze', 'workstation', '公开工作站 README 提供交互式工程学习入口。'],
	])
		connect(conceptId(topic), 'engineering:' + project, 'learning-transfer', note);
	const graph = {
		schemaVersion: 1,
		nodes: [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id, 'en')),
		edges: [...edges.values()].sort((a, b) =>
			(a.from + '|' + a.type + '|' + a.to).localeCompare(b.from + '|' + b.type + '|' + b.to, 'en')
		),
	};
	validateKnowledgeGraph(graph);
	return graph;
}

export function validateKnowledgeGraph(graph) {
	const byId = new Map(graph.nodes.map((n) => [n.id, n]));
	if (byId.size !== graph.nodes.length) throw new Error('Duplicate node ID');
	const keys = new Set();
	const allowed = {
		contains: [['course', 'archive']],
		teaches: [['course', 'simulation']],
		covers: [['course', 'concept']],
		documents: [['course', 'article']],
		'demonstrated-by': [['concept', 'simulation']],
		'documented-by': [
			['concept', 'archive'],
			['concept', 'article'],
		],
		prerequisite: [['concept', 'concept']],
		related: [['concept', 'concept']],
		'learning-transfer': [['concept', 'engineering']],
	};
	const incoming = new Map();
	for (const edge of graph.edges) {
		const a = byId.get(edge.from),
			b = byId.get(edge.to),
			key = edge.from + '|' + edge.type + '|' + edge.to;
		if (!a || !b || a === b || keys.has(key) || !allowed[edge.type]?.some(([x, y]) => x === a.kind && y === b.kind))
			throw new Error('Invalid edge: ' + key);
		if (edge.type === 'learning-transfer' && (!edge.note || !b.evidence)) throw new Error('Transfer lacks provenance');
		keys.add(key);
		incoming.set(edge.to, (incoming.get(edge.to) ?? 0) + 1);
	}
	for (const node of graph.nodes) {
		if (
			!node.url ||
			!node.title ||
			!['course', 'archive', 'simulation', 'article', 'concept', 'engineering'].includes(node.kind)
		)
			throw new Error('Invalid node: ' + node.id);
		if (['archive', 'simulation', 'concept', 'engineering'].includes(node.kind) && !incoming.has(node.id))
			throw new Error('Disconnected node: ' + node.id);
	}
	const visiting = new Set(),
		done = new Set();
	const visit = (id) => {
		if (visiting.has(id)) throw new Error('Prerequisite cycle: ' + id);
		if (done.has(id)) return;
		visiting.add(id);
		for (const e of graph.edges) if (e.type === 'prerequisite' && e.from === id) visit(e.to);
		visiting.delete(id);
		done.add(id);
	};
	for (const n of graph.nodes) visit(n.id);
	return graph;
}

export function graphNeighbors(graph, id) {
	const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
	return graph.edges
		.filter((e) => e.from === id || e.to === id)
		.map((e) => ({ edge: e, node: nodes.get(e.from === id ? e.to : e.from), direction: e.from === id ? 'out' : 'in' }));
}
