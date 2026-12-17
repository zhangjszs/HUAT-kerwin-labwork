// Explicit, evidence-linked aliases. Keys are stable course ID + local sub-lab ID.
export const knowledgeAliases = {
	'data-structures:linear-list': ['顺序表', '线性表插入', 'sequential list'],
	'data-structures:stack-queue': ['顺序栈', '进制转换', 'stack'],
	'data-structures:strings': ['字符串拼接', '子串', 'substring'],
	'data-structures:array': ['稀疏矩阵', '大数阶乘', 'sparse matrix'],
	'data-structures:binary-tree': ['非递归遍历', '二叉树遍历', 'binary tree'],
	'data-structures:graphs': ['邻接表', '深度优先搜索', 'DFS'],
	'data-structures:search': ['折半查找', '二分查找', 'binary search'],
	'data-structures:sort': ['冒泡排序', '快速排序', '堆排序', 'quicksort', 'heapsort'],
	'data-structures-course-design:search-engines': ['可解迷宫', '图搜索', 'pathfinding'],
	'data-structures-course-design:python-astar': ['A*', '启发式搜索', 'PyQt5'],
	'algorithm-design-analysis:round-robin': ['循环赛', '分治法', 'round robin tournament'],
	'algorithm-design-analysis:activity-selection': ['活动选择', '贪心算法', 'greedy'],
	'algorithm-design-analysis:matrix-chain': ['矩阵连乘', '动态规划', 'matrix chain'],
	'algorithm-design-analysis:graph-coloring': ['回溯法', '三色问题', 'graph coloring'],
	'algorithm-design-analysis:shortest-path': ['Dijkstra', '松弛操作', 'shortest path'],
	'operating-system:lab-1': ['进程创建', 'fork', 'waitpid', 'exec'],
	'operating-system:lab-2': ['线程互斥', '信号量', '生产者消费者', 'mutex', 'semaphore'],
	'operating-system:lab-3': ['进程间通信', 'IPC', '双向管道', 'pipe'],
	'operating-system:lab-4': ['处理机调度', '先来先服务', '短作业优先', 'FCFS', 'SJF'],
	'operating-system:lab-5': ['页面置换', '分页置换', '动态分区', 'FIFO', 'LRU', 'OPT', 'page replacement'],
	'operating-system:lab-6': ['文件管理', '目录遍历', 'filesystem'],
	'computer-organization:alu': ['算术逻辑单元', 'ALU', 'DBUS', '运算器'],
	'computer-organization:dual-port-ram': ['双口RAM', '双端口RAM', 'SRAM', 'BUSY'],
	'computer-organization:datapath': ['寄存器堆', '数据通路', 'datapath', 'register file'],
	'computer-organization:microprogram': ['微程序控制', '微指令', '微地址', 'microprogram'],
	'computer-network:cabling': ['网线线序', '568A', '568B'],
	'computer-network:lan': ['碰撞域', '数据链路层', 'collision domain'],
	'computer-network:vlan': ['虚拟局域网', 'VLAN', '广播域'],
	'computer-network:router': ['网络号', '子网', 'router'],
	'computer-network:static-route': ['静态路由', '默认路由', 'static routing'],
	'computer-network:arp': ['地址解析协议', 'ARP', 'ARP缓存'],
	'computer-network:tcp': ['三次握手', 'TCP握手', 'Wireshark', 'TCP'],
	'computer-network:socket': ['套接字', 'Java Socket', '客户端服务器'],
	'computer-network:red-ared': ['随机早期检测', 'ARED', 'RED概率'],
	'computer-network:red-shape': ['改进RED', '升半哥西', 'Sigmoid'],
	'computer-network:red-queue': ['队列管理', '丢包仿真', 'queue simulation'],
	'compiler-principles:lexical-scan': ['词法分析', '词法扫描', 'lexer'],
	'compiler-principles:recursive-descent': ['递归下降', '表达式解析', 'recursive descent'],
	'database:lab-1': ['SPJ', '视图', '索引', '关系查询'],
	'database:lab-4': ['数据库设计', '订单明细', '多对多'],
	'database:lab-5': ['MySQL C API', '单表增删改查', 'MySQL客户端'],
	'java-web-lab:jsp-jdbc': ['JDBC', 'JSP表单', '数据库连接'],
	'java-web-lab:session-cart': ['会话管理', 'HttpSession', '购物车'],
	'java-web-lab:dao-login': ['DAO', 'Servlet登录', 'LoginServlet'],
	'java-web-lab:student-mvc': ['MVC', '学生信息管理', 'StudentServlet'],
	'microcomputer-principles:timer-interrupt': ['8253', '8259A', 'IRQ3', '中断向量'],
	'microcomputer-principles:decimal-addition': ['BCD加法', 'ADC', 'AAA'],
	'linux-system-application:gcc-make': ['GCC', 'Makefile', '多文件编译'],
	'ml-practice:evaluation': ['交叉验证', 'ROC-AUC', 'F1'],
};

export function normalizeSearch(value) {
	return value
		.normalize('NFKC')
		.normalize('NFKD')
		.toLowerCase()
		.replace(/\p{M}+/gu, '')
		.trim()
		.replace(/\s+/g, ' ');
}

export function searchWords(value) {
	return normalizeSearch(value)
		.split(/\s+|(?<=\p{Script=Han})(?=[a-z0-9*])|(?<=[a-z0-9*])(?=\p{Script=Han})/u)
		.filter(Boolean);
}

function fieldScore(word, field, title) {
	if (field === word) return title ? 40 : 26;
	if (/^[a-z0-9]{1,3}$/.test(word)) {
		const tokens = field.split(/[^a-z0-9]+/);
		// Retain incremental short searches; three-character acronyms require a complete token.
		const match = word.length < 3 ? tokens.some((token) => token.startsWith(word)) : tokens.includes(word);
		return match ? (title ? 16 : 10) : 0;
	}
	if (field.startsWith(word)) return title ? 22 : 14;
	if (field.includes(word)) return title ? 16 : 9;
	if (title && /^[a-z]{3,}$/.test(word)) {
		let at = 0;
		for (const c of word) {
			at = field.indexOf(c, at) + 1;
			if (!at) return 0;
		}
		return 1;
	}
	return 0;
}

export function rankSearch(entries, query, limit = 8) {
	const phrase = normalizeSearch(query);
	if (!phrase || phrase.length > 256) return [];
	const words = searchWords(phrase);
	if (words.length > 32) return [];
	return entries
		.map((entry, index) => {
			const fields = [entry.text, ...entry.keywords].map(normalizeSearch);
			const scores = words.map((word) => Math.max(...fields.map((field, i) => fieldScore(word, field, i === 0))));
			if (scores.some((score) => score === 0)) return null;
			const title = fields[0];
			const bonus = title === phrase ? 100 : title.length > 2 && phrase.includes(title) ? 50 : 0;
			return { entry, index, score: scores.reduce((a, b) => a + b, 0) + bonus };
		})
		.filter((item) => item !== null)
		.sort((a, b) => b.score - a.score || a.index - b.index)
		.slice(0, limit)
		.map(({ entry }) => entry);
}

export function makeLabEntries(projects, t) {
	return projects.flatMap((p) =>
		(p.subLabs ?? []).map((lab) => ({
			target: { id: 'explorer', slug: p.slug, lab: lab.id },
			text: lab.title,
			category: t('子实验', 'Sub-lab') + ' · ' + t(p.courseTitle.zh, p.courseTitle.en),
			keywords: [
				p.courseTitle.zh,
				p.courseTitle.en,
				p.courseId,
				p.slug,
				lab.id,
				lab.summary,
				lab.codePath ?? '',
				...(knowledgeAliases[p.courseId + ':' + lab.id] ?? []),
			],
		}))
	);
}

export function makeContentEntries(projects, articles, t) {
	return [
		...projects.map((p) => ({
			target: { id: 'explorer', slug: p.slug },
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
		...makeLabEntries(projects, t),
		...articles.map((a) => ({
			target: { id: 'reader', slug: a.slug },
			text: a.title,
			category: t('深入解析', 'Deep dive'),
			keywords: [a.slug, ...a.tags, a.description.zh, a.description.en],
		})),
	];
}

export function resolveArchiveTarget(projects, articles, slug, lab) {
	const project = projects.find((item) => item.slug === slug);
	if (project) {
		return lab && project.subLabs?.some((item) => item.id === lab)
			? { id: 'explorer', slug, lab }
			: { id: 'explorer', slug };
	}
	return articles.some((item) => item.slug === slug) ? { id: 'reader', slug } : null;
}
