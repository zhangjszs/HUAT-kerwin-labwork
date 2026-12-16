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
assert.deepEqual(coreExperiments.map(({ id, course, zh, en, anchor }) => ({ id, course, zh, en, anchor })), coreExperimentCatalog);
const execute = (id, input) => id === 'maze' ? runMaze(input) : id === 'red' ? runRed(input) : id === 'schedule' ? runSchedule(input) : runCoreExperiment(id, input);
const timings = [];
for (const expected of fixture.experiments) {
	const run = execute(expected.id, expected.input);
	assert.deepEqual(run.result, expected.result, expected.id);
	assert.equal(run.frames.length, expected.frames, expected.id);
	assert.equal(serializeRun(run), serializeRun(execute(expected.id, expected.input)), expected.id);
	assert.deepEqual(JSON.parse(serializeRun(run)), run);
	assert.ok(run.frames.every((f, i) => f.step === i), expected.id);
	assert.ok(run.frames.length <= 2000);
	assert.ok(Buffer.byteLength(JSON.stringify(run)) <= 2_500_000, expected.id);
	for (let i=0;i<5;i++) {
		const start=performance.now();
		execute(expected.id, expected.input);
		timings.push(performance.now()-start);
	}
}
assert.equal(fixture.experiments.length, 23);
timings.sort((a,b)=>a-b);
const p95=timings[Math.ceil(timings.length*.95)-1];
// Generous regression ceiling for a hosted shared runner, not a browser latency claim.
assert.ok(p95 < 100, 'Default simulation P95 exceeds 100 ms: '+p95);
console.log(JSON.stringify({ replayed: fixture.experiments.length, samples:timings.length, p95Ms:p95 }));

if(process.argv.includes('--dist')){
	const dist=new URL('../dist/',import.meta.url);
	const home=readFileSync(new URL('index.html',dist),'utf8');
	const graph=readFileSync(new URL('knowledge/graph.json',dist),'utf8');
	const sizes={homeGzip:gzipSync(home).length,graphGzip:gzipSync(graph).length};
	assert.ok(sizes.homeGzip<150_000,'Homepage gzip exceeds 150 kB');
	assert.ok(sizes.graphGzip<100_000,'Graph JSON gzip exceeds 100 kB');
	const assets=new URL('_astro/',dist);
	const files=readdirSync(assets);
	const chunks=files.filter(n=>/^SandboxApp\..*\.js$/.test(n));
	assert.equal(chunks.length,1,'Sandbox must remain lazy');
	assert.ok(!home.includes(chunks[0]),'Homepage must not preload sandbox');
	sizes.sandboxGzip=gzipSync(readFileSync(new URL(chunks[0],assets))).length;
	assert.ok(sizes.sandboxGzip<100_000,'Sandbox gzip exceeds 100 kB');
	assert.ok(existsSync(new URL('knowledge/index.html',dist)));
	console.log(JSON.stringify(sizes));
}
