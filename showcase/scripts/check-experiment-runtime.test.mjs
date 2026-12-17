import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	runExperiment,
	serializeRun,
	replayCursor,
	seededRandom,
} from '../src/components/win7/apps/sandbox/experiment-runtime.mjs';
import {
	runMaze,
	runRed,
	runSchedule,
	parseJobs,
	defaultWalls,
	processes,
	solveMaze,
	advanceRed,
	schedule,
} from '../src/components/win7/apps/sandbox/experiment-definitions.mjs';

const red = { rate: 5, min: 4, max: 12, probability: 25, seed: 42, steps: 100 };
const maze = { walls: [...defaultWalls], method: 'BFS' };
const equal = (a, b) => assert.deepEqual(a, b);

test('maze paths are valid, shortest BFS/A* agree, DFS reaches goal', () => {
	for (const walls of [[], [...defaultWalls], [1, 7]]) {
		const results = ['BFS', 'DFS', 'A*'].map((method) => runMaze({ walls, method }));
		equal(results[0].result.path.length, results[2].result.path.length);
		for (const run of results) {
			const path = run.result.path;
			if (walls.length === 2) equal(path, []);
			else {
				equal(path[0], 0);
				equal(path.at(-1), 34);
				for (let i = 1; i < path.length; i++) {
					assert.ok(!walls.includes(path[i]));
					equal(
						Math.abs(Math.floor(path[i] / 7) - Math.floor(path[i - 1] / 7)) +
							Math.abs((path[i] % 7) - (path[i - 1] % 7)),
						1
					);
				}
			}
			equal(run.frames.at(-1).state.path, path);
			assert.ok(run.frames.length <= 37);
		}
	}
});

test('maze default and legacy compatibility', () => {
	const old = solveMaze(defaultWalls, 'BFS');
	const run = runMaze(maze);
	equal(run.result.path, old.path);
	equal(run.result.explored, [...old.explored]);
	equal(run.frames[0].state.explored, []);
	assert.throws(() => runMaze({ walls: [0], method: 'BFS' }));
	assert.throws(() => runMaze({ walls: [], method: 'invalid' }));
});

test('maze BFS/A* shortest-distance agreement on 128 seeded layouts', () => {
	const random = seededRandom(2026);
	for (let i = 0; i < 128; i++) {
		const walls = Array.from({ length: 33 }, (_, j) => j + 1).filter(() => random() < 0.3);
		const bfs = runMaze({ walls, method: 'BFS' });
		const astar = runMaze({ walls, method: 'A*' });
		equal(bfs.result.path.length, astar.result.path.length);
	}
});

test('RED is repeatable and packet accounting is conserved', () => {
	const a = runRed(red),
		b = runRed(red);
	equal(serializeRun(a), serializeRun(b));
	equal(a.frames.length, 101);
	for (const { step, state } of a.frames) {
		assert.ok(state.depth >= 0 && state.depth <= 24);
		assert.ok(state.avg >= 0 && state.avg <= 24);
		equal(state.accepted + state.early + state.congestion + state.tail, step * red.rate);
	}
	equal(a.result, a.frames.at(-1).state);
	assert.notEqual(serializeRun(a), serializeRun(runRed({ ...red, seed: 43 })));
});

test('RED zero arrivals and invalid threshold/seed bounds', () => {
	const run = runRed({ ...red, rate: 0, steps: 200 });
	equal(run.result, { depth: 0, avg: 0, accepted: 0, early: 0, congestion: 0, tail: 0 });
	for (const patch of [{ min: 12, max: 12 }, { seed: -1 }, { steps: 201 }, { rate: 21 }, { probability: 101 }])
		assert.throws(() => runRed({ ...red, ...patch }));
});

test('known default FCFS and SJF results', () => {
	const fcfs = runSchedule({ jobs: processes, method: 'FCFS', quantum: 2 });
	const sjf = runSchedule({ jobs: processes, method: 'SJF', quantum: 2 });
	equal(fcfs.result.waiting, 4.75);
	equal(fcfs.result.turnaround, 8.75);
	equal(sjf.result.waiting, 4);
	equal(sjf.result.turnaround, 8);
	equal(fcfs.result, schedule('FCFS', 2));
});

test('scheduler handles unsorted arrivals, idle time, and RR boundary arrivals', () => {
	const jobs = [
		{ id: 'P2', arrival: 3, burst: 1 },
		{ id: 'P1', arrival: 1, burst: 4 },
	];
	const r = runSchedule({ jobs, method: 'RR', quantum: 2 });
	equal(r.result.segments, [
		{ id: 'idle', start: 0, end: 1 },
		{ id: 'P1', start: 1, end: 3 },
		{ id: 'P2', start: 3, end: 4 },
		{ id: 'P1', start: 4, end: 6 },
	]);
	equal(r.result.waiting, 0.5);
	equal(r.result.turnaround, 3);
	equal(r.frames.at(-1).state.completed, 2);
});

test('schedule work conservation and completion for all modes', () => {
	const random = seededRandom(17);
	for (let i = 0; i < 64; i++) {
		const jobs = Array.from({ length: 8 }, (_, j) => ({
			id: 'P' + (j + 1),
			arrival: Math.floor(random() * 51),
			burst: 1 + Math.floor(random() * 20),
		}));
		for (const method of ['FCFS', 'SJF', 'RR']) {
			const r = runSchedule({ jobs, method, quantum: 1 + Math.floor(random() * 5) });
			let clock = 0;
			for (const s of r.result.segments) {
				equal(s.start, clock);
				assert.ok(s.end > s.start);
				clock = s.end;
			}
			for (const job of jobs) {
				const segments = r.result.segments.filter((s) => s.id === job.id);
				equal(
					segments.reduce((n, s) => n + s.end - s.start, 0),
					job.burst
				);
				assert.ok(segments.every((s) => s.start >= job.arrival));
			}
			equal(r.frames.at(-1).state.completed, jobs.length);
			equal(r.result.turnaround - r.result.waiting, jobs.reduce((n, p) => n + p.burst, 0) / jobs.length);
		}
	}
});

test('input validation, replay bounds and JSON export', () => {
	equal(parseJobs('0, 3\n2，4'), [
		{ id: 'P1', arrival: 0, burst: 3 },
		{ id: 'P2', arrival: 2, burst: 4 },
	]);
	for (const input of ['', '1,0', '51,2', '1.5,2', '1,2\ninvalid']) assert.throws(() => parseJobs(input));
	assert.throws(() => runSchedule({ jobs: [processes[0], processes[0]], method: 'RR', quantum: 1 }));
	equal(replayCursor(-9, 10, 'clamp'), 0);
	equal(replayCursor(9, 10, 'next'), 9);
	equal(replayCursor(0, 10, 'previous'), 0);
	equal(replayCursor(2, 10, 'last'), 9);
	equal(replayCursor(2, 0, 'next'), 0);
	const input = { walls: [], method: 'BFS' };
	const run = runMaze(input);
	input.walls.push(1);
	equal(run.input.walls, []);
	assert.ok(Object.isFrozen(run.frames[0].state.explored));
	equal(JSON.parse(serializeRun(run)), run);
});

test('runtime enforces bounded traces and isolated snapshots', () => {
	const def = {
		id: 'fixture',
		version: '1',
		normalize: (x) => x,
		execute: (x, emit) => {
			const s = { n: 0 };
			emit('initial', s);
			s.n = 1;
			emit('next', s);
			return s;
		},
	};
	const r = runExperiment(def, {});
	equal(r.frames[0].state.n, 0);
	equal(r.result.n, 1);
	assert.throws(() =>
		runExperiment(
			{
				...def,
				execute: (x, emit) => {
					for (let i = 0; i < 2001; i++) emit('tick', {});
					return {};
				},
			},
			{}
		)
	);
	assert.throws(() =>
		runExperiment(
			{
				...def,
				execute: (x, emit) => {
					emit('tick', { n: NaN });
					return {};
				},
			},
			{}
		)
	);
	assert.throws(() => runExperiment({ ...def, execute: () => ({}) }, {}));
});
