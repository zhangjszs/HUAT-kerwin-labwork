import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { gzipSync } from 'node:zlib';
import { coreExperiments, runCoreExperiment } from '../src/components/win7/apps/sandbox/core408.mjs';
import { coreExperimentCatalog } from '../src/components/win7/apps/sandbox/core408-catalog.mjs';
import { runMaze, runRed, runSchedule } from '../src/components/win7/apps/sandbox/experiment-definitions.mjs';
import { serializeRun } from '../src/components/win7/apps/sandbox/experiment-runtime.mjs';

const fixture = JSON.parse(readFileSync(new URL('./acceptance-fixtures.json', import.meta.url), 'utf8'));
assert.equal(fixture.schemaVersion, 1);
assert.deepEqual(
	coreExperiments.map(({ id, course, zh, en, anchor }) => ({ id, course, zh, en, anchor })),
	coreExperimentCatalog
);
const execute = (id, input) =>
	id === 'maze'
		? runMaze(input)
		: id === 'red'
			? runRed(input)
			: id === 'schedule'
				? runSchedule(input)
				: runCoreExperiment(id, input);
const timings = [];
for (const expected of fixture.experiments) {
	const run = execute(expected.id, expected.input);
	assert.deepEqual(run.result, expected.result, expected.id);
	assert.equal(run.frames.length, expected.frames, expected.id);
	assert.equal(serializeRun(run), serializeRun(execute(expected.id, expected.input)), expected.id);
	assert.deepEqual(JSON.parse(serializeRun(run)), run);
	assert.ok(
		run.frames.every((f, i) => f.step === i),
		expected.id
	);
	assert.ok(run.frames.length <= 2000);
	assert.ok(Buffer.byteLength(JSON.stringify(run)) <= 2_500_000, expected.id);
	for (let i = 0; i < 5; i++) {
		const start = performance.now();
		execute(expected.id, expected.input);
		timings.push(performance.now() - start);
	}
}
assert.equal(fixture.experiments.length, 23);
const stress = [
	['sort-408', { values: Array.from({ length: 24 }, (_, i) => 24 - i), method: 'bubble' }],
	['cache-408', { sets: 64, ways: 8, block: 64, addresses: Array.from({ length: 64 }, (_, i) => 0xffffffff - i * 64) }],
	[
		'graph-408',
		{
			nodes: 16,
			edges: Array.from({ length: 16 }, (_, i) => Array.from({ length: 16 - i - 1 }, (_, j) => [i, i + j + 1])).flat(),
			start: 0,
		},
	],
	['pages-408', { references: Array.from({ length: 80 }, (_, i) => i % 9), frames: 8, method: 'OPT' }],
	['gbn-408', { frames: 32, window: 31, sequenceBits: 5, loseOnce: Array.from({ length: 32 }, (_, i) => i) }],
	[
		'delay-408',
		{
			packetBits: 1000000,
			rates: Array(8).fill(1000000000),
			distanceKm: Array(8).fill(100000),
			speedKmPerSec: 1,
			packets: 32,
		},
	],
	[
		'schedule',
		{
			method: 'RR',
			quantum: 1,
			jobs: Array.from({ length: 8 }, (_, i) => ({ id: 'P' + (i + 1), arrival: 50, burst: 20 })),
		},
	],
	['red', { rate: 20, min: 1, max: 23, probability: 100, seed: 4294967295, steps: 200 }],
];
for (const [id, input] of stress) {
	const run = execute(id, input);
	assert.equal(serializeRun(run), serializeRun(execute(id, input)), id);
	assert.ok(run.frames.length <= 2000, id);
	assert.ok(Buffer.byteLength(JSON.stringify(run)) <= 2_500_000, id);
	console.log(JSON.stringify({ stress: id, frames: run.frames.length, bytes: Buffer.byteLength(JSON.stringify(run)) }));
}
timings.sort((a, b) => a - b);
const p95 = timings[Math.ceil(timings.length * 0.95) - 1];
// Generous regression ceiling for a hosted shared runner, not a browser latency claim.
assert.ok(p95 < 100, 'Default simulation P95 exceeds 100 ms: ' + p95);
console.log(JSON.stringify({ replayed: fixture.experiments.length, samples: timings.length, p95Ms: p95 }));

if (process.argv.includes('--dist')) {
	const dist = new URL('../dist/', import.meta.url);
	const home = readFileSync(new URL('index.html', dist), 'utf8');
	const graph = readFileSync(new URL('knowledge/graph.json', dist), 'utf8');
	const sizes = { homeGzip: gzipSync(home).length, graphGzip: gzipSync(graph).length };
	assert.ok(sizes.homeGzip < 150_000, 'Homepage gzip exceeds 150 kB');
	assert.ok(sizes.graphGzip < 100_000, 'Graph JSON gzip exceeds 100 kB');
	const assets = new URL('_astro/', dist);
	const files = readdirSync(assets);
	const chunks = files.filter((n) => /^SandboxApp\..*\.js$/.test(n));
	assert.equal(chunks.length, 1, 'Sandbox must remain lazy');
	assert.ok(!home.includes(chunks[0]), 'Homepage must not preload sandbox');
	sizes.sandboxGzip = gzipSync(readFileSync(new URL(chunks[0], assets))).length;
	assert.ok(sizes.sandboxGzip < 100_000, 'Sandbox gzip exceeds 100 kB');
	assert.ok(existsSync(new URL('knowledge/index.html', dist)));
	console.log(JSON.stringify(sizes));
}
