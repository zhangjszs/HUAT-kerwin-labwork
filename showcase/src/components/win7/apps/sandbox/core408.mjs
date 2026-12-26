import { runExperiment } from './experiment-runtime.mjs';

const int = (x, min, max) => {
	if (!Number.isInteger(x) || x < min || x > max) throw new Error('Expected integer ' + min + '–' + max);
	return x;
};
const list = (x, min, max, low, high) => {
	if (!Array.isArray(x) || x.length < min || x.length > max) throw new Error('Invalid list length');
	return x.map((v) => int(v, low, high));
};
const pick = (x, values) => {
	if (!values.includes(x)) throw new Error('Expected one of: ' + values.join(', '));
	return x;
};
const bits = (x, max = 64) => {
	if (typeof x !== 'string' || !/^[01]+$/.test(x) || x.length > max) throw new Error('Invalid binary string');
	return x;
};
const make = (id, course, zh, en, defaults, normalize, execute, anchor = '', { version = '1.0.0', example } = {}) => ({
	id,
	course,
	zh,
	en,
	defaults,
	anchor,
	example,
	definition: { id, version, normalize, execute },
});

const sorting = make(
	'sort-408',
	'data-structures',
	'排序算法',
	'Sorting',
	{ values: [5, 2, 4, 1, 3], method: 'insertion' },
	(x) => ({
		values: list(x.values, 1, 24, -999, 999),
		method: pick(x.method, ['insertion', 'binary-insertion', 'bubble', 'selection']),
	}),
	(x, emit) => {
		const a = [...x.values];
		let comparisons = 0,
			writes = 0;
		const frame = (label, i, j) => emit(label, { values: a, i, j, comparisons, writes });
		const swap = (i, j) => {
			[a[i], a[j]] = [a[j], a[i]];
			writes += 2;
		};
		frame('initial', -1, -1);
		if (x.method === 'insertion' || x.method === 'binary-insertion') {
			for (let i = 1; i < a.length; i++) {
				const key = a[i];
				let position = i;
				if (x.method === 'binary-insertion') {
					let lo = 0,
						hi = i - 1;
					while (lo <= hi) {
						const mid = Math.floor((lo + hi) / 2);
						comparisons++;
						emit('probe', { values: a, i, key, lo, hi, mid, comparisons, writes });
						// Equal elements must stay ahead of the incoming key.
						if (a[mid] <= key) lo = mid + 1;
						else hi = mid - 1;
					}
					position = lo;
				} else {
					while (position > 0) {
						comparisons++;
						if (a[position - 1] <= key) break;
						position--;
					}
				}
				for (let j = i; j > position; j--) {
					a[j] = a[j - 1];
					writes++;
				}
				a[position] = key;
				writes++;
				frame('insert', i, position);
			}
		} else if (x.method === 'bubble') {
			for (let end = a.length - 1; end > 0; end--) {
				let changed = false;
				for (let j = 0; j < end; j++) {
					comparisons++;
					if (a[j] > a[j + 1]) {
						swap(j, j + 1);
						changed = true;
					}
					frame('compare', j, j + 1);
				}
				if (!changed) break;
			}
		} else {
			for (let i = 0; i < a.length - 1; i++) {
				let k = i;
				for (let j = i + 1; j < a.length; j++) {
					comparisons++;
					if (a[j] < a[k]) k = j;
				}
				if (k !== i) swap(i, k);
				frame('select', i, k);
			}
		}
		return { values: a, comparisons, writes };
	},
	'sort',
	{
		version: '1.1.0',
		example: {
			zh: '运行折半插入排序',
			en: 'Run binary insertion sort',
			hintZh:
				'对同一组数比较 insertion 和 binary-insertion。comparisons 只统计关键字比较，writes 包括元素右移和每趟写回，临时变量赋值不计。',
			hintEn:
				'Compare insertion and binary-insertion on the same values. Comparisons count key comparisons. Writes count array shifts and the final placement on each pass, excluding temporary variables.',
			input: { values: [5, 2, 4, 1, 3], method: 'binary-insertion' },
		},
	}
);

const binarySearch = make(
	'binary-search-408',
	'data-structures',
	'折半查找',
	'Binary search',
	{ values: [1, 3, 5, 7, 9, 11], target: 7 },
	(x) => {
		const a = list(x.values, 1, 64, -999, 999);
		if (a.some((v, i) => i > 0 && v < a[i - 1])) throw new Error('Values must be sorted');
		return { values: a, target: int(x.target, -999, 999) };
	},
	(x, emit) => {
		let lo = 0,
			hi = x.values.length - 1,
			comparisons = 0;
		emit('initial', { lo, hi, mid: -1, comparisons });
		while (lo <= hi) {
			const mid = Math.floor((lo + hi) / 2);
			comparisons++;
			emit('compare', { lo, hi, mid, value: x.values[mid], comparisons });
			if (x.values[mid] === x.target) return { index: mid, comparisons };
			if (x.values[mid] < x.target) lo = mid + 1;
			else hi = mid - 1;
		}
		emit('not-found', { lo, hi, mid: -1, comparisons });
		return { index: -1, comparisons };
	},
	'search'
);

const brackets = make(
	'stack-408',
	'data-structures',
	'栈与括号匹配',
	'Stack brackets',
	{ text: '{[()()]}' },
	(x) => {
		if (typeof x.text !== 'string' || x.text.length > 80 || !/^[()[\]{}]*$/.test(x.text))
			throw new Error('Use brackets only');
		return { text: x.text };
	},
	(x, emit) => {
		const stack = [];
		const pairs = { ')': '(', ']': '[', '}': '{' };
		emit('initial', { stack, index: -1 });
		for (let i = 0; i < x.text.length; i++) {
			const c = x.text[i];
			if ('([{'.includes(c)) stack.push(c);
			else if (stack.pop() !== pairs[c]) {
				emit('mismatch', { stack, index: i, character: c });
				return { valid: false, index: i };
			}
			emit('scan', { stack, index: i, character: c });
		}
		return { valid: stack.length === 0, index: stack.length ? x.text.length : -1 };
	},
	'stack-queue'
);

const traversal = make(
	'tree-408',
	'data-structures',
	'二叉树遍历',
	'Binary tree traversal',
	{ tree: [1, 2, 3, 4, 5, null, 6], method: 'inorder' },
	(x) => {
		if (!Array.isArray(x.tree) || x.tree.length < 1 || x.tree.length > 31 || x.tree[0] === null)
			throw new Error('Invalid tree');
		const tree = Array.from(x.tree, (v) => (v === null ? null : int(v, -999, 999)));
		if (tree.some((v, i) => i > 0 && v !== null && tree[Math.floor((i - 1) / 2)] === null))
			throw new Error('Orphan node');
		return { tree, method: pick(x.method, ['preorder', 'inorder', 'postorder', 'level']) };
	},
	(x, emit) => {
		const order = [];
		const present = (i) => i < x.tree.length && x.tree[i] !== null;
		const visit = (i) => {
			order.push(x.tree[i]);
			emit('visit', { index: i, order });
		};
		emit('initial', { index: -1, order });
		const dfs = (i) => {
			if (!present(i)) return;
			if (x.method === 'preorder') visit(i);
			dfs(2 * i + 1);
			if (x.method === 'inorder') visit(i);
			dfs(2 * i + 2);
			if (x.method === 'postorder') visit(i);
		};
		if (x.method === 'level') {
			const q = [0];
			while (q.length) {
				const i = q.shift();
				visit(i);
				for (const j of [2 * i + 1, 2 * i + 2]) if (present(j)) q.push(j);
			}
		} else dfs(0);
		return { order };
	},
	'binary-tree'
);

const graph = make(
	'graph-408',
	'data-structures',
	'图的广度优先遍历',
	'Graph BFS',
	{
		nodes: 5,
		edges: [
			[0, 1],
			[0, 2],
			[1, 3],
			[2, 4],
		],
		start: 0,
	},
	(x) => {
		const n = int(x.nodes, 1, 16);
		if (!Array.isArray(x.edges) || x.edges.length > 120) throw new Error('Invalid edges');
		return { nodes: n, edges: x.edges.map((e) => list(e, 2, 2, 0, n - 1)), start: int(x.start, 0, n - 1) };
	},
	(x, emit) => {
		const adj = Array.from({ length: x.nodes }, () => []);
		for (const [a, b] of x.edges) {
			adj[a].push(b);
			adj[b].push(a);
		}
		adj.forEach((a) => a.sort((a, b) => a - b));
		const distance = Array(x.nodes).fill(-1),
			order = [],
			queue = [x.start];
		distance[x.start] = 0;
		emit('initial', { queue, distance, order });
		while (queue.length) {
			const u = queue.shift();
			order.push(u);
			for (const v of adj[u])
				if (distance[v] < 0) {
					distance[v] = distance[u] + 1;
					queue.push(v);
				}
			emit('expand', { node: u, queue, distance, order });
		}
		return { order, distance };
	},
	'graphs'
);

const alu = make(
	'alu-408',
	'computer-organization',
	'补码运算与标志位',
	'Two’s complement ALU',
	{ width: 8, a: 127, b: 1, op: 'add' },
	(x) => {
		const width = int(x.width, 2, 16),
			m = 2 ** width;
		return { width, a: int(x.a, -m / 2, m - 1), b: int(x.b, -m / 2, m - 1), op: pick(x.op, ['add', 'sub']) };
	},
	(x, emit) => {
		const m = 2 ** x.width,
			mask = m - 1,
			a = x.a & mask,
			b = x.b & mask,
			operand = x.op === 'sub' ? ~b & mask : b;
		let carry = x.op === 'sub' ? 1 : 0,
			result = 0;
		emit('initial', { a, b, operand, carry, result });
		for (let i = 0; i < x.width; i++) {
			const s = ((a >> i) & 1) + ((operand >> i) & 1) + carry;
			result |= (s & 1) << i;
			carry = s >> 1;
			emit('bit', { bit: i, result, carry });
		}
		const sa = (a >> (x.width - 1)) & 1,
			sb = (b >> (x.width - 1)) & 1,
			sr = (result >> (x.width - 1)) & 1;
		return {
			unsigned: result,
			signed: sr ? result - m : result,
			CF: x.op === 'sub' ? 1 - carry : carry,
			OF: Number(x.op === 'add' ? sa === sb && sr !== sa : sa !== sb && sr !== sa),
			ZF: Number(result === 0),
			SF: sr,
		};
	},
	'alu'
);

const cache = make(
	'cache-408',
	'computer-organization',
	'Cache 组相联与 LRU',
	'Set associative cache',
	{ sets: 2, ways: 2, block: 4, addresses: [0, 4, 8, 0, 16, 8, 4] },
	(x) => {
		const power = (v, max) => {
			int(v, 1, max);
			if (v & (v - 1)) throw new Error('Power of two required');
			return v;
		};
		return {
			sets: power(x.sets, 64),
			ways: int(x.ways, 1, 8),
			block: power(x.block, 256),
			addresses: list(x.addresses, 1, 64, 0, 2 ** 32 - 1),
		};
	},
	(x, emit) => {
		const sets = Array.from({ length: x.sets }, () => []);
		let hits = 0;
		const setBits = Math.log2(x.sets),
			offsetBits = Math.log2(x.block);
		const layout = {
			capacityBytes: x.sets * x.ways * x.block,
			tagBits: 32 - setBits - offsetBits,
			setBits,
			offsetBits,
		};
		emit('initial', { layout, sets, hits });
		for (const address of x.addresses) {
			const block = Math.floor(address / x.block),
				set = block % x.sets,
				tag = Math.floor(block / x.sets),
				line = sets[set],
				i = line.indexOf(tag),
				hit = i >= 0;
			let evicted = null;
			if (hit) {
				hits++;
				line.splice(i, 1);
			} else if (line.length === x.ways) evicted = line.shift();
			line.push(tag);
			emit('access', { address, set, tag, offset: address % x.block, hit, evicted, sets, hits });
		}
		return { hits, misses: x.addresses.length - hits, sets };
	},
	'',
	{
		version: '1.1.0',
		example: {
			zh: '运行 32 KiB 八路 Cache 示例',
			en: 'Run 32 KiB eight-way cache',
			hintZh:
				'按字节编址，起点显示 32 位地址的标记位、组号位和块内偏移位数。每组从左到右按最近访问时间排列，最左侧优先淘汰。',
			hintEn:
				'The first step splits a 32-bit byte address into tag, set and offset bits. Each set lists tags from least to most recently used. The leftmost tag is evicted first.',
			input: {
				sets: 64,
				ways: 8,
				block: 64,
				addresses: [0, 4096, 8192, 12288, 16384, 20480, 24576, 28672, 63, 32768, 4294967295],
			},
		},
	}
);

const pipeline = make(
	'pipeline-408',
	'computer-organization',
	'流水线时空图',
	'Ideal pipeline',
	{ stages: 5, instructions: 6, clock: 2 },
	(x) => ({ stages: int(x.stages, 2, 10), instructions: int(x.instructions, 1, 24), clock: int(x.clock, 1, 100) }),
	(x, emit) => {
		const cycles = x.stages + x.instructions - 1;
		for (let c = 0; c <= cycles; c++) {
			const stages = Array.from({ length: x.stages }, (_, s) => {
				const i = c - s;
				return i >= 1 && i <= x.instructions ? i : null;
			});
			emit('cycle', { cycle: c, stages, completed: Math.min(x.instructions, Math.max(0, c - x.stages + 1)) });
		}
		return {
			cycles,
			pipelineTime: cycles * x.clock,
			serialTime: x.instructions * x.stages * x.clock,
			speedup: (x.instructions * x.stages) / cycles,
		};
	}
);

const hamming = make(
	'hamming-408',
	'computer-organization',
	'海明码单错纠正',
	'Hamming SEC',
	{ data: '1011', flip: 3 },
	(x) => {
		const data = bits(x.data, 16);
		let r = 0;
		while (2 ** r < data.length + r + 1) r++;
		return { data, flip: int(x.flip, 0, data.length + r) };
	},
	(x, emit) => {
		let r = 0;
		while (2 ** r < x.data.length + r + 1) r++;
		const n = x.data.length + r,
			a = Array(n + 1).fill(0);
		let k = 0;
		for (let i = 1; i <= n; i++) if (i & (i - 1)) a[i] = Number(x.data[k++]);
		emit('place-data', { word: a.slice(1) });
		for (let p = 1; p <= n; p *= 2) {
			let v = 0;
			for (let i = 1; i <= n; i++) if (i & p) v ^= a[i];
			a[p] = v;
			emit('parity', { position: p, word: a.slice(1) });
		}
		const encoded = a.slice(1).join('');
		if (x.flip) a[x.flip] ^= 1;
		const received = a.slice(1).join('');
		let syndrome = 0;
		for (let i = 1; i <= n; i++) if (a[i]) syndrome ^= i;
		emit('syndrome', { word: a.slice(1), syndrome });
		if (syndrome) a[syndrome] ^= 1;
		emit('correct', { word: a.slice(1) });
		return {
			encoded,
			received,
			syndrome,
			corrected: a.slice(1).join(''),
			decoded: a.filter((_, i) => i > 0 && Boolean(i & (i - 1))).join(''),
		};
	}
);

const float32 = make(
	'float-408',
	'computer-organization',
	'IEEE 754 单精度解析',
	'IEEE 754 binary32',
	{ hex: 'C1200000' },
	(x) => {
		if (typeof x.hex !== 'string' || !/^[0-9a-fA-F]{8}$/.test(x.hex)) throw new Error('Use eight hex digits');
		return { hex: x.hex.toUpperCase() };
	},
	(x, emit) => {
		const u = parseInt(x.hex, 16) >>> 0,
			sign = u >>> 31,
			exponent = (u >>> 23) & 255,
			fraction = u & 0x7fffff;
		emit('fields', { sign, exponent, fraction });
		const kind =
			exponent === 255
				? fraction
					? 'NaN'
					: 'infinity'
				: exponent === 0
					? fraction
						? 'subnormal'
						: 'zero'
					: 'normal';
		const power = exponent === 0 ? -126 : exponent - 127,
			significand = (exponent === 0 ? 0 : 1) + fraction / 2 ** 23;
		const value =
			kind === 'NaN'
				? 'NaN'
				: kind === 'infinity'
					? sign
						? '-Infinity'
						: 'Infinity'
					: kind === 'zero'
						? sign
							? '-0'
							: '0'
						: String((sign ? -1 : 1) * significand * 2 ** power);
		emit('decode', {
			kind,
			power: exponent === 255 ? null : power,
			significand: exponent === 255 ? null : significand,
			value,
		});
		return { kind, value, sign, exponent, fraction };
	}
);

const pages = make(
	'pages-408',
	'operating-system',
	'页面置换',
	'Page replacement',
	{ references: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2], frames: 3, method: 'LRU' },
	(x) => ({
		references: list(x.references, 1, 80, 0, 99),
		frames: int(x.frames, 1, 8),
		method: pick(x.method, ['FIFO', 'LRU', 'OPT']),
	}),
	(x, emit) => {
		const memory = [],
			order = [];
		let faults = 0;
		emit('initial', { memory, faults });
		for (let i = 0; i < x.references.length; i++) {
			const p = x.references[i],
				hit = memory.includes(p);
			let evicted = null;
			if (!hit) {
				faults++;
				if (memory.length === x.frames) {
					let victim = order[0];
					if (x.method === 'OPT') {
						const next = (v) => {
							const n = x.references.slice(i + 1).indexOf(v);
							return n < 0 ? Infinity : n;
						};
						victim = memory.reduce((a, b) => (next(b) > next(a) ? b : a), memory[0]);
					}
					evicted = victim;
					memory.splice(memory.indexOf(victim), 1, p);
					order.splice(order.indexOf(victim), 1);
				} else memory.push(p);
				order.push(p);
			} else if (x.method === 'LRU') {
				order.splice(order.indexOf(p), 1);
				order.push(p);
			}
			emit('access', { index: i, page: p, hit, evicted, memory, faults });
		}
		return { faults, hits: x.references.length - faults, memory };
	},
	'lab-5'
);

const banker = make(
	'banker-408',
	'operating-system',
	'银行家算法安全性检查',
	'Banker safety',
	{
		available: [3, 3, 2],
		allocation: [
			[0, 1, 0],
			[2, 0, 0],
			[3, 0, 2],
			[2, 1, 1],
			[0, 0, 2],
		],
		maximum: [
			[7, 5, 3],
			[3, 2, 2],
			[9, 0, 2],
			[2, 2, 2],
			[4, 3, 3],
		],
	},
	(x) => {
		const available = list(x.available, 1, 5, 0, 100);
		if (
			!Array.isArray(x.allocation) ||
			x.allocation.length < 1 ||
			x.allocation.length > 8 ||
			!Array.isArray(x.maximum) ||
			x.maximum.length !== x.allocation.length
		)
			throw new Error('Invalid matrices');
		const m = available.length,
			allocation = x.allocation.map((a) => list(a, m, m, 0, 100)),
			maximum = x.maximum.map((a) => list(a, m, m, 0, 100));
		if (allocation.some((a, i) => a.some((v, j) => v > maximum[i][j]))) throw new Error('Allocation exceeds maximum');
		return { available, allocation, maximum };
	},
	(x, emit) => {
		const work = [...x.available],
			sequence = [],
			need = x.maximum.map((a, i) => a.map((v, j) => v - x.allocation[i][j]));
		emit('initial', { work, need, sequence });
		for (;;) {
			const i = need.findIndex((a, i) => !sequence.includes(i) && a.every((v, j) => v <= work[j]));
			if (i < 0) break;
			sequence.push(i);
			work.forEach((v, j) => (work[j] = v + x.allocation[i][j]));
			emit('finish', { process: i, work, need, sequence });
		}
		return { safe: sequence.length === need.length, sequence, work };
	}
);

const disk = make(
	'disk-408',
	'operating-system',
	'磁盘调度',
	'Disk scheduling',
	{ head: 53, requests: [98, 183, 37, 122, 14, 124, 65, 67], method: 'SSTF' },
	(x) => {
		const tracks = x.tracks === undefined ? 200 : int(x.tracks, 1, 65536);
		return {
			tracks,
			head: int(x.head, 0, tracks - 1),
			requests: list(x.requests, 1, 64, 0, tracks - 1),
			method: pick(x.method, ['FCFS', 'SSTF', 'LOOK-up', 'C-SCAN-up', 'C-SCAN-down']),
		};
	},
	(x, emit) => {
		let head = x.head,
			total = 0;
		const pending = [...x.requests],
			order = [];
		let up = x.method !== 'C-SCAN-down';
		const travel = (next, event) => {
			total += Math.abs(next - head);
			head = next;
			if (event === 'seek') order.push(head);
			emit(event, { head, total, pending, order });
		};
		emit('initial', { head, total, pending, order });
		while (pending.length) {
			let i = 0;
			if (x.method === 'SSTF')
				i = pending.reduce((best, v, j) => (Math.abs(v - head) < Math.abs(pending[best] - head) ? j : best), 0);
			else if (x.method !== 'FCFS') {
				let candidates = pending.map((v, j) => ({ v, j })).filter((a) => (up ? a.v >= head : a.v <= head));
				if (!candidates.length) {
					if (x.method === 'LOOK-up') up = !up;
					else {
						// C-SCAN only wraps if unserved requests remain behind the head.
						const edge = up ? x.tracks - 1 : 0;
						if (head !== edge) travel(edge, 'boundary');
						travel(up ? 0 : x.tracks - 1, 'wrap');
					}
					candidates = pending.map((v, j) => ({ v, j }));
				}
				candidates.sort((a, b) => (up ? a.v - b.v : b.v - a.v));
				i = candidates[0].j;
			}
			travel(pending.splice(i, 1)[0], 'seek');
		}
		return { order, total };
	},
	'',
	{
		version: '1.1.0',
		example: {
			zh: '运行 400 磁道 C-SCAN 示例',
			en: 'Run 400-track C-SCAN',
			hintZh:
				'C-SCAN-down 向小号磁道扫描，C-SCAN-up 向大号扫描。到达边界和回卷都计入总移动距离，只有服务请求才写入 order。',
			hintEn:
				'C-SCAN-down scans toward track 0. C-SCAN-up scans toward the highest track. Travel to the boundary and back counts toward total. Only serviced requests enter order.',
			input: { tracks: 400, head: 200, requests: [300, 120, 110, 0, 160, 210, 399], method: 'C-SCAN-down' },
		},
	}
);

const partition = make(
	'partition-408',
	'operating-system',
	'动态分区首次/最佳适应',
	'Dynamic partition allocation',
	{
		capacity: 100,
		method: 'first',
		operations: [{ allocate: 20 }, { allocate: 30 }, { free: 1 }, { allocate: 10 }, { free: 2 }],
	},
	(x) => {
		const capacity = int(x.capacity, 1, 200);
		if (!Array.isArray(x.operations) || x.operations.length < 1 || x.operations.length > 40)
			throw new Error('Invalid operations');
		return {
			capacity,
			method: pick(x.method, ['first', 'best']),
			operations: x.operations.map((o) => {
				if (!o || Object.keys(o).length !== 1) throw new Error('Invalid operation');
				if ('allocate' in o) return { allocate: int(o.allocate, 1, capacity) };
				if ('free' in o) return { free: int(o.free, 1, 40) };
				throw new Error('Invalid operation');
			}),
		};
	},
	(x, emit) => {
		const blocks = [{ start: 0, size: x.capacity, id: 0 }];
		let nextId = 1,
			failed = 0;
		emit('initial', { blocks, failed });
		for (const op of x.operations) {
			let success = false;
			if ('allocate' in op) {
				const candidates = blocks.map((b, i) => ({ b, i })).filter(({ b }) => b.id === 0 && b.size >= op.allocate);
				if (x.method === 'best') candidates.sort((a, b) => a.b.size - b.b.size || a.i - b.i);
				if (candidates.length) {
					const { b, i } = candidates[0],
						newBlock = { start: b.start, size: op.allocate, id: nextId++ };
					blocks.splice(
						i,
						1,
						newBlock,
						...(b.size > op.allocate ? [{ start: b.start + op.allocate, size: b.size - op.allocate, id: 0 }] : [])
					);
					success = true;
				}
			} else {
				const b = blocks.find((b) => b.id === op.free);
				if (b) {
					b.id = 0;
					success = true;
					for (let i = 0; i < blocks.length - 1;) {
						if (!blocks[i].id && !blocks[i + 1].id) {
							blocks[i].size += blocks[i + 1].size;
							blocks.splice(i + 1, 1);
						} else i++;
					}
				}
			}
			if (!success) failed++;
			emit('operation', { op, success, blocks, failed });
		}
		return { blocks, failed };
	},
	'lab-5'
);

const paging = make(
	'paging-408',
	'operating-system',
	'页式地址转换',
	'Paged address translation',
	{ pageSize: 1024, pageTable: [5, -1, 2, 8], addresses: [0, 1025, 2049, 4096] },
	(x) => {
		const pageSize = int(x.pageSize, 16, 4096);
		if (pageSize & (pageSize - 1)) throw new Error('Page size must be power of two');
		return {
			pageSize,
			pageTable: list(x.pageTable, 1, 32, -1, 65535),
			addresses: list(x.addresses, 1, 64, 0, 2 ** 24 - 1),
		};
	},
	(x, emit) => {
		const results = [];
		emit('initial', { results });
		for (const address of x.addresses) {
			const page = Math.floor(address / x.pageSize),
				offset = address % x.pageSize,
				frame = x.pageTable[page] ?? -1;
			const status = page >= x.pageTable.length ? 'out-of-range' : frame < 0 ? 'page-fault' : 'mapped';
			const row = { address, page, offset, status, physical: status === 'mapped' ? frame * x.pageSize + offset : null };
			results.push(row);
			emit('translate', row);
		}
		return { results };
	}
);

const crc = make(
	'crc-408',
	'computer-network',
	'CRC 循环冗余校验',
	'CRC division',
	{ data: '1101011011', polynomial: '10011' },
	(x) => {
		const data = bits(x.data),
			polynomial = bits(x.polynomial, 16);
		if (polynomial.length < 2 || !polynomial.startsWith('1') || !polynomial.endsWith('1'))
			throw new Error('Invalid generator');
		return { data, polynomial };
	},
	(x, emit) => {
		const degree = x.polynomial.length - 1,
			work = (x.data + '0'.repeat(degree)).split('').map(Number),
			g = x.polynomial.split('').map(Number);
		emit('initial', { work: work.join('') });
		for (let i = 0; i < x.data.length; i++) {
			if (work[i]) {
				for (let j = 0; j < g.length; j++) work[i + j] ^= g[j];
				emit('xor', { offset: i, work: work.join('') });
			} else emit('skip', { offset: i, work: work.join('') });
		}
		const remainder = work.slice(-degree).join('');
		return { remainder, codeword: x.data + remainder };
	}
);

function ipv4(value) {
	if (typeof value !== 'string' || !/^\d{1,3}(\.\d{1,3}){3}$/.test(value)) throw new Error('Invalid IPv4');
	return value.split('.').reduce((n, p) => n * 256 + int(Number(p), 0, 255), 0) >>> 0;
}
const ipText = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
const maskFor = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
const subnet = make(
	'subnet-408',
	'computer-network',
	'IPv4 子网划分',
	'IPv4 subnet',
	{ ip: '192.168.1.130', prefix: 26 },
	(x) => ({ ip: ipText(ipv4(x.ip)), prefix: int(x.prefix, 0, 32) }),
	(x, emit) => {
		const ip = ipv4(x.ip),
			mask = maskFor(x.prefix),
			network = (ip & mask) >>> 0,
			broadcast = (network | ~mask) >>> 0;
		emit('mask', { ip: x.ip, mask: ipText(mask), prefix: x.prefix });
		emit('range', { network: ipText(network), last: ipText(broadcast) });
		const count = 2 ** (32 - x.prefix);
		return {
			network: ipText(network),
			mask: ipText(mask),
			last: ipText(broadcast),
			usable: Math.max(0, count - 2),
			firstHost: count > 2 ? ipText(network + 1) : null,
			lastHost: count > 2 ? ipText(broadcast - 1) : null,
			convention: 'traditional-subnet-excludes-network-and-broadcast',
		};
	},
	'router'
);

const routing = make(
	'routing-408',
	'computer-network',
	'最长前缀匹配',
	'Longest prefix match',
	{
		destination: '10.1.2.3',
		routes: [
			{ network: '0.0.0.0', prefix: 0, next: 'default' },
			{ network: '10.0.0.0', prefix: 8, next: 'R1' },
			{ network: '10.1.0.0', prefix: 16, next: 'R2' },
			{ network: '10.1.2.0', prefix: 24, next: 'R3' },
		],
	},
	(x) => {
		const destination = ipText(ipv4(x.destination));
		if (!Array.isArray(x.routes) || x.routes.length < 1 || x.routes.length > 32) throw new Error('Invalid routes');
		return {
			destination,
			routes: x.routes.map((r) => {
				const prefix = int(r.prefix, 0, 32),
					n = ipv4(r.network);
				if ((n & maskFor(prefix)) >>> 0 !== n) throw new Error('Route not aligned');
				if (typeof r.next !== 'string' || !r.next.trim() || r.next.length > 40) throw new Error('Invalid next hop');
				return { network: ipText(n), prefix, next: r.next };
			}),
		};
	},
	(x, emit) => {
		let best = null;
		emit('initial', { best });
		for (const route of x.routes) {
			const match = (ipv4(x.destination) & maskFor(route.prefix)) >>> 0 === ipv4(route.network);
			if (match && (!best || route.prefix > best.prefix)) best = route;
			emit('compare', { route, match, best });
		}
		return { best };
	},
	'static-route'
);

const gbn = make(
	'gbn-408',
	'computer-network',
	'GBN 滑动窗口（简化轮次）',
	'Go-back-N rounds',
	{ frames: 8, window: 3, sequenceBits: 3, loseOnce: [1, 5] },
	(x) => {
		const frames = int(x.frames, 1, 32),
			sequenceBits = int(x.sequenceBits, 1, 5);
		return {
			frames,
			sequenceBits,
			window: int(x.window, 1, 2 ** sequenceBits - 1),
			loseOnce: [...new Set(list(x.loseOnce, 0, 32, 0, frames - 1))],
		};
	},
	(x, emit) => {
		let base = 0,
			expected = 0,
			transmissions = 0,
			rounds = 0;
		const lost = new Set(x.loseOnce);
		emit('initial', { base, expected, transmissions });
		while (base < x.frames) {
			rounds++;
			const end = Math.min(x.frames, base + x.window);
			for (let i = base; i < end; i++) {
				transmissions++;
				const drop = lost.delete(i);
				if (!drop && i === expected) expected++;
				emit(drop ? 'lost' : i < expected ? 'accepted-or-duplicate' : 'out-of-order', {
					frame: i,
					sequence: i % 2 ** x.sequenceBits,
					base,
					expected,
					transmissions,
				});
			}
			base = expected;
			emit('cumulative-ack', { base, expected, transmissions });
		}
		return { delivered: expected, transmissions, retransmissions: transmissions - x.frames, rounds };
	}
);

const delay = make(
	'delay-408',
	'computer-network',
	'存储转发时延',
	'Store-and-forward delay',
	{ packetBits: 12000, rates: [1000000, 2000000], distanceKm: [100, 200], speedKmPerSec: 200000, packets: 3 },
	(x) => {
		const rates = list(x.rates, 1, 8, 1, 1000000000);
		return {
			packetBits: int(x.packetBits, 1, 1000000),
			rates,
			distanceKm: list(x.distanceKm, rates.length, rates.length, 0, 100000),
			speedKmPerSec: int(x.speedKmPerSec, 1, 300000),
			packets: int(x.packets, 1, 32),
		};
	},
	(x, emit) => {
		const free = x.rates.map(() => 0),
			arrival = [];
		emit('initial', { free, arrival });
		for (let p = 0; p < x.packets; p++) {
			let ready = 0;
			for (let i = 0; i < x.rates.length; i++) {
				const start = Math.max(ready, free[i]),
					end = start + x.packetBits / x.rates[i];
				free[i] = end;
				ready = end + x.distanceKm[i] / x.speedKmPerSec;
				emit('hop', { packet: p, hop: i, start, end, arrival: ready });
			}
			arrival.push(ready);
		}
		return { firstSeconds: arrival[0], lastSeconds: arrival.at(-1), arrival };
	}
);

export const coreExperiments = [
	sorting,
	binarySearch,
	brackets,
	traversal,
	graph,
	alu,
	cache,
	pipeline,
	hamming,
	float32,
	pages,
	banker,
	disk,
	partition,
	paging,
	crc,
	subnet,
	routing,
	gbn,
	delay,
];
export function runCoreExperiment(id, input) {
	const experiment = coreExperiments.find((item) => item.id === id);
	if (!experiment) throw new Error('Unknown experiment');
	return runExperiment(experiment.definition, input);
}
