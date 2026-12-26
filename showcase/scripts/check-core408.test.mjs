import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { coreExperiments, runCoreExperiment } from '../src/components/win7/apps/sandbox/core408.mjs';
import { serializeRun, seededRandom } from '../src/components/win7/apps/sandbox/experiment-runtime.mjs';

const run = (id, input) => runCoreExperiment(id, input).result;
const defaults = (id) => coreExperiments.find((e) => e.id === id).defaults;
test('exactly 20 new experiments, five per course; deterministic trace and export', () => {
	assert.equal(coreExperiments.length, 20);
	assert.equal(new Set(coreExperiments.map((e) => e.id)).size, 20);
	for (const course of new Set(coreExperiments.map((e) => e.course)))
		assert.equal(coreExperiments.filter((e) => e.course === course).length, 5);
	for (const e of coreExperiments) {
		const a = runCoreExperiment(e.id, e.defaults),
			b = runCoreExperiment(e.id, e.defaults);
		assert.ok(a.frames.length > 0);
		assert.equal(serializeRun(a), serializeRun(b));
		assert.deepEqual(JSON.parse(serializeRun(a)), a);
		assert.throws(() => runCoreExperiment(e.id, null));
	}
});
test('sort known and random inputs across four algorithms', () => {
	const r = seededRandom(73);
	for (let i = 0; i < 40; i++) {
		const values = Array.from({ length: 24 }, () => Math.floor(r() * 101) - 50);
		for (const method of ['insertion', 'binary-insertion', 'bubble', 'selection'])
			assert.deepEqual(
				run('sort-408', { values, method }).values,
				[...values].sort((a, b) => a - b)
			);
	}
});
test('binary insertion searches past equal keys and retains the direct insertion write count', () => {
	const method = 'binary-insertion';
	const input = { ...defaults('sort-408'), method };
	const trace = runCoreExperiment('sort-408', input);
	assert.deepEqual(trace.result, { values: [1, 2, 3, 4, 5], comparisons: 7, writes: 11 });
	assert.equal(trace.frames.filter((f) => f.label === 'probe').length, 7);
	for (let size = 1; size <= 6; size++) {
		for (let mask = 0; mask < 2 ** size; mask++) {
			const values = Array.from({ length: size }, (_, i) => (mask >> i) & 1);
			const binary = runCoreExperiment('sort-408', { values, method });
			const direct = run('sort-408', { values, method: 'insertion' });
			assert.equal(binary.result.writes, direct.writes);
			assert.deepEqual(binary.result.values, direct.values);
			for (const { label, state } of binary.frames) {
				if (label !== 'insert') continue;
				const rank = values.slice(0, state.i).filter((v) => v <= values[state.i]).length;
				assert.equal(state.j, rank);
			}
		}
	}
});
test('binary search valid indices and absent values', () => {
	assert.equal(run('binary-search-408', defaults('binary-search-408')).index, 3);
	assert.equal(run('binary-search-408', { values: [1, 3, 5], target: 2 }).index, -1);
	assert.throws(() => run('binary-search-408', { values: [3, 1], target: 1 }));
});
test('stack brackets nesting and mismatch', () => {
	for (const text of ['', '()', '{[()]}']) assert.equal(run('stack-408', { text }).valid, true);
	for (const text of ['([)]', '(', '}']) assert.equal(run('stack-408', { text }).valid, false);
});
test('tree four traversal orders', () => {
	const tree = [1, 2, 3, 4, 5, null, 6];
	for (const [method, order] of Object.entries({
		preorder: [1, 2, 4, 5, 3, 6],
		inorder: [4, 2, 5, 1, 3, 6],
		postorder: [4, 5, 2, 6, 3, 1],
		level: [1, 2, 3, 4, 5, 6],
	}))
		assert.deepEqual(run('tree-408', { tree, method }).order, order);
});
test('BFS shortest distances including disconnected graph', () => {
	assert.deepEqual(run('graph-408', defaults('graph-408')).distance, [0, 1, 1, 2, 2]);
	assert.deepEqual(run('graph-408', { nodes: 3, edges: [[0, 1]], start: 0 }).distance, [0, 1, -1]);
});
test('ALU all 4-bit combinations and flags', () => {
	for (let a = 0; a < 16; a++)
		for (let b = 0; b < 16; b++)
			for (const op of ['add', 'sub']) {
				const r = run('alu-408', { width: 4, a, b, op });
				const val = op === 'add' ? a + b : a - b,
					sa = a >= 8 ? a - 16 : a,
					sb = b >= 8 ? b - 16 : b,
					s = op === 'add' ? sa + sb : sa - sb;
				assert.equal(r.unsigned, (val + 16) % 16);
				assert.equal(r.CF, Number(val < 0 || val >= 16));
				assert.equal(r.OF, Number(s < -8 || s > 7));
				assert.equal(r.ZF, Number(r.unsigned === 0));
				assert.equal(r.SF, Number(r.unsigned >= 8));
			}
});
test('cache LRU hit/miss and eviction', () => {
	const r = run('cache-408', { sets: 1, ways: 2, block: 4, addresses: [0, 4, 0, 8, 4] });
	assert.equal(r.hits, 1);
	assert.equal(r.misses, 4);
	assert.deepEqual(r.sets, [[2, 1]]);
});
test('32-byte four-way cache uses five offset bits and evicts the least recently used tag', () => {
	const config = { sets: 4, ways: 4, block: 32, addresses: [0, 31, 128, 256, 384, 512, 0] };
	const trace = runCoreExperiment('cache-408', config);
	assert.deepEqual(trace.result, { hits: 1, misses: 6, sets: [[2, 3, 4, 0], [], [], []] });
	assert.deepEqual(trace.frames[2].state, {
		address: 31,
		set: 0,
		tag: 0,
		offset: 31,
		hit: true,
		evicted: null,
		sets: [[0], [], [], []],
		hits: 1,
	});
	assert.equal(trace.frames[6].state.evicted, 0);
	assert.equal(trace.frames[7].state.evicted, 1);
	assert.throws(() => runCoreExperiment('cache-408', { ...config, block: 48 }), /Power of two/);
	assert.throws(() => runCoreExperiment('cache-408', { ...config, sets: 128 }), /1–64/);
});
test('32 KiB eight-way cache splits 32-bit addresses and refreshes LRU on a block hit', () => {
	const input = {
		sets: 64,
		ways: 8,
		block: 64,
		addresses: [0, 4096, 8192, 12288, 16384, 20480, 24576, 28672, 63, 32768, 0xffffffff],
	};
	const { frames, result } = runCoreExperiment('cache-408', input);
	assert.deepEqual(frames[0].state.layout, { capacityBytes: 32768, tagBits: 20, setBits: 6, offsetBits: 6 });
	assert.equal(frames[9].state.hit, true);
	assert.equal(frames[10].state.evicted, 1);
	assert.deepEqual(result.sets[0], [2, 3, 4, 5, 6, 7, 0, 8]);
	assert.deepEqual(result.sets[63], [0xfffff]);
	assert.equal(result.hits, 1);
	for (const { state } of frames.slice(1)) {
		assert.equal(state.offset, state.address & 63);
		assert.equal(state.set, (state.address >>> 6) & 63);
		assert.equal(state.tag, state.address >>> 12);
	}
	assert.throws(() => run('cache-408', { ...input, addresses: [2 ** 32] }));
	assert.throws(() => run('cache-408', { ...input, ways: 9 }));
	assert.throws(() => run('cache-408', { ...input, sets: 48 }));
	const direct = runCoreExperiment('cache-408', { sets: 1, ways: 1, block: 1, addresses: [0xffffffff] });
	assert.deepEqual(direct.frames[0].state.layout, { capacityBytes: 1, tagBits: 32, setBits: 0, offsetBits: 0 });
	assert.deepEqual(direct.result.sets, [[0xffffffff]]);
});

test('ideal pipeline cycle counts', () => {
	const r = run('pipeline-408', defaults('pipeline-408'));
	assert.equal(r.cycles, 10);
	assert.equal(r.pipelineTime, 20);
	assert.equal(r.serialTime, 60);
});
test('Hamming exhaustive single-bit correction', () => {
	for (let i = 0; i < 16; i++)
		for (let flip = 0; flip <= 7; flip++) {
			const data = i.toString(2).padStart(4, '0'),
				r = run('hamming-408', { data, flip });
			assert.equal(r.decoded, data);
			assert.equal(r.syndrome, flip);
			assert.equal(r.corrected, r.encoded);
		}
});
test('binary32 normal, negative zero, special and subnormal', () => {
	for (const [hex, value] of [
		['C1200000', '-10'],
		['3F800000', '1'],
		['80000000', '-0'],
		['7F800000', 'Infinity'],
		['7FC00000', 'NaN'],
		['00000001', String(2 ** -149)],
	])
		assert.equal(run('float-408', { hex }).value, value);
});
test('page replacement classic reference string', () => {
	for (const [method, faults] of [
		['FIFO', 10],
		['LRU', 9],
		['OPT', 7],
	])
		assert.equal(run('pages-408', { ...defaults('pages-408'), method }).faults, faults);
});
test('banker safe and unsafe', () => {
	assert.equal(run('banker-408', defaults('banker-408')).safe, true);
	assert.equal(run('banker-408', { available: [0], allocation: [[1], [1]], maximum: [[2], [2]] }).safe, false);
});
test('disk scheduling textbook results', () => {
	assert.equal(run('disk-408', { ...defaults('disk-408'), method: 'FCFS' }).total, 640);
	assert.equal(run('disk-408', defaults('disk-408')).total, 236);
	assert.equal(run('disk-408', { ...defaults('disk-408'), method: 'LOOK-up' }).total, 299);
});
test('C-SCAN counts physical travel, including the wrap, but only serves requests', () => {
	const input = { tracks: 400, head: 200, requests: [300, 120, 110, 0, 160, 210, 399], method: 'C-SCAN-down' };
	const trace = runCoreExperiment('disk-408', input);
	assert.deepEqual(trace.result, { order: [160, 120, 110, 0, 399, 300, 210], total: 788 });
	const wrap = trace.frames.find((f) => f.label === 'wrap');
	assert.equal(wrap.state.head, 399);
	assert.equal(wrap.state.total, 599);
	assert.deepEqual(wrap.state.order, [160, 120, 110, 0]);
	const up = { head: 50, requests: [40, 50, 55, 40, 5], method: 'C-SCAN-up', tracks: 100 };
	const reverse = runCoreExperiment('disk-408', up);
	assert.deepEqual(reverse.result, { order: [50, 55, 5, 40, 40], total: 188 });
	assert.deepEqual(
		reverse.frames.map((f) => f.label),
		['initial', 'seek', 'seek', 'boundary', 'wrap', 'seek', 'seek', 'seek']
	);
	assert.deepEqual(run('disk-408', { ...up, requests: [55, 50] }), { order: [50, 55], total: 5 });
	assert.throws(() => run('disk-408', { ...up, tracks: 55 }));
	assert.throws(() => run('disk-408', { ...up, tracks: null }));
	assert.throws(() => run('disk-408', { ...defaults('disk-408'), head: 200 }));
});
test('C-SCAN matches a track-by-track sweep in both directions for every nonempty five-track subset', () => {
	const tracks = 5;
	for (const direction of [-1, 1]) {
		const method = direction > 0 ? 'C-SCAN-up' : 'C-SCAN-down';
		for (let head = 0; head < tracks; head++) {
			for (let mask = 1; mask < 2 ** tracks; mask++) {
				const requests = [0, 1, 2, 3, 4].filter((track) => mask & (1 << track));
				const order = [];
				let current = head,
					total = 0;
				for (let step = 0; step < tracks; step++) {
					if (requests.includes(current)) order.push(current);
					if (order.length === requests.length) break;
					const next = (current + direction + tracks) % tracks;
					total += Math.abs(next - current);
					current = next;
				}
				assert.deepEqual(run('disk-408', { tracks, head, requests, method }), { order, total });
			}
		}
	}
});
test('partition coalesces adjacent free blocks and preserves capacity', () => {
	const r = run('partition-408', {
		capacity: 100,
		method: 'first',
		operations: [{ allocate: 20 }, { allocate: 30 }, { free: 1 }, { free: 2 }],
	});
	assert.deepEqual(r.blocks, [{ start: 0, size: 100, id: 0 }]);
	assert.equal(r.failed, 0);
});
test('paging distinguishes page fault and invalid address', () => {
	const r = run('paging-408', defaults('paging-408'));
	assert.deepEqual(
		r.results.map((v) => v.status),
		['mapped', 'page-fault', 'mapped', 'out-of-range']
	);
	assert.equal(r.results[2].physical, 2049);
});
test('CRC textbook remainder and zero remainder for encoded word', () => {
	const r = run('crc-408', defaults('crc-408'));
	assert.equal(r.remainder, '1110');
	assert.equal(run('crc-408', { data: r.codeword, polynomial: '10011' }).remainder, '0000');
});
test('subnet mask and traditional host count', () => {
	const r = run('subnet-408', defaults('subnet-408'));
	assert.equal(r.network, '192.168.1.128');
	assert.equal(r.last, '192.168.1.191');
	assert.equal(r.usable, 62);
	assert.equal(run('subnet-408', { ip: '255.255.255.255', prefix: 0 }).network, '0.0.0.0');
});
test('longest prefix and no route', () => {
	assert.equal(run('routing-408', defaults('routing-408')).best.next, 'R3');
	assert.equal(
		run('routing-408', { destination: '10.0.0.1', routes: [{ network: '192.168.0.0', prefix: 16, next: 'R' }] }).best,
		null
	);
});
test('GBN delivery, retransmission and window bound', () => {
	const a = run('gbn-408', { frames: 4, window: 3, sequenceBits: 2, loseOnce: [] });
	assert.equal(a.transmissions, 4);
	const b = run('gbn-408', { frames: 4, window: 3, sequenceBits: 2, loseOnce: [1] });
	assert.equal(b.delivered, 4);
	assert.equal(b.transmissions, 6);
	assert.throws(() => run('gbn-408', { frames: 4, window: 4, sequenceBits: 2, loseOnce: [] }));
});
test('store-forward pipeline and one packet reference', () => {
	const r = run('delay-408', {
		packetBits: 1000,
		rates: [1000, 1000],
		distanceKm: [0, 0],
		speedKmPerSec: 1,
		packets: 3,
	});
	assert.equal(r.firstSeconds, 2);
	assert.equal(r.lastSeconds, 4);
});

test('all course references and declared sub-lab anchors exist in source archives', () => {
	for (const experiment of coreExperiments) {
		const mdx = readFileSync(new URL('../src/content/projects/' + experiment.course + '.mdx', import.meta.url), 'utf8');
		if (experiment.anchor) {
			const lines = mdx.split('\n').map((line) => line.trim());
			assert.ok(
				lines.some(
					(line) =>
						line === '- id: ' + experiment.anchor ||
						line === "- id: '" + experiment.anchor + "'" ||
						line === '- id: "' + experiment.anchor + '"'
				),
				experiment.id
			);
		}
	}
});
