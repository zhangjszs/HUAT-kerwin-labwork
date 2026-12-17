import { runExperiment, seededRandom } from './experiment-runtime.mjs';

export const mazeWidth = 7;
export const mazeSize = 35;
export const defaultWalls = new Set(
	['S..#...', '##.#.#.', '.......', '.#.#.#.', '...#..G']
		.join('')
		.split('')
		.flatMap((cell, index) => (cell === '#' ? [index] : []))
);

export const capacity = 24;
export const service = 3;
export const initialQueue = { depth: 0, avg: 0, accepted: 0, early: 0, congestion: 0, tail: 0 };
export const initialRed = { rate: 5, min: 4, max: 12, probability: 25 };
export const processes = [
	{ id: 'P1', arrival: 0, burst: 7 },
	{ id: 'P2', arrival: 2, burst: 4 },
	{ id: 'P3', arrival: 4, burst: 1 },
	{ id: 'P4', arrival: 5, burst: 4 },
];

function integer(value, low, high, label) {
	if (!Number.isInteger(value) || value < low || value > high) throw new Error('Invalid ' + label);
	return value;
}

function choice(value, options, label) {
	if (!options.includes(value)) throw new Error('Invalid ' + label);
	return value;
}

export function solveMaze(walls, method, emit = () => {}) {
	const goal = mazeSize - 1;
	const distance = new Map([[0, 0]]);
	const previous = new Map();
	const explored = new Set();
	const queue = [0];
	const row = (i) => Math.floor(i / mazeWidth);
	const column = (i) => i % mazeWidth;
	const heuristic = (i) => row(goal) - row(i) + column(goal) - column(i);
	const frame = (label, current, path = []) =>
		emit(label, { current, explored: [...explored], frontier: [...queue], path });
	frame('initial', null);
	while (queue.length) {
		if (method === 'A*') queue.sort((a, b) => distance.get(a) + heuristic(a) - distance.get(b) - heuristic(b));
		const current = method === 'DFS' ? queue.pop() : queue.shift();
		explored.add(current);
		if (current === goal) {
			const path = [goal];
			while (path.at(-1) !== 0) path.push(previous.get(path.at(-1)));
			path.reverse();
			frame('goal', current, path);
			return { path, explored };
		}
		const r = row(current);
		const c = column(current);
		for (const [y, x] of [
			[r, c + 1],
			[r + 1, c],
			[r, c - 1],
			[r - 1, c],
		]) {
			const next = y * mazeWidth + x;
			if (x < 0 || x >= mazeWidth || y < 0 || next >= mazeSize || walls.has(next) || explored.has(next)) continue;
			const length = distance.get(current) + 1;
			if (distance.has(next) && (method !== 'A*' || distance.get(next) <= length)) continue;
			previous.set(next, current);
			if (!distance.has(next)) queue.push(next);
			distance.set(next, length);
		}
		frame('expand', current);
	}
	frame('unreachable', null);
	return { path: [], explored };
}

export function advanceRed(state, settings, random = Math.random) {
	const next = { ...state, depth: Math.max(0, state.depth - service) };
	if (next.depth === 0) next.avg *= 0.92;
	for (let i = 0; i < settings.rate; i++) {
		next.avg += 0.08 * (next.depth - next.avg);
		if (next.depth >= capacity) next.tail++;
		else if (next.avg >= settings.max) next.congestion++;
		else if (
			next.avg > settings.min &&
			random() < ((settings.probability / 100) * (next.avg - settings.min)) / (settings.max - settings.min)
		)
			next.early++;
		else {
			next.depth++;
			next.accepted++;
		}
	}
	return next;
}

export function schedule(method, quantum, jobs = processes, emit = () => {}) {
	const future = jobs
		.map((p, index) => ({ ...p, index, remaining: p.burst }))
		.sort((a, b) => a.arrival - b.arrival || a.index - b.index);
	const queue = [];
	const segments = [];
	let time = 0;
	let turnaround = 0;
	let waiting = 0;
	let completed = 0;
	const enqueue = () => {
		while (future[0]?.arrival <= time) queue.push(future.shift());
	};
	const frame = (label) =>
		emit(label, {
			time,
			segments: segments.map((segment) => ({ ...segment })),
			ready: queue.map((p) => p.id),
			completed,
			waiting: completed ? waiting / completed : 0,
			turnaround: completed ? turnaround / completed : 0,
		});
	enqueue();
	frame('initial');
	while (future.length || queue.length) {
		if (!queue.length) {
			const end = future[0].arrival;
			segments.push({ id: 'idle', start: time, end });
			time = end;
			enqueue();
			frame('idle');
		}
		if (method === 'SJF') queue.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival || a.index - b.index);
		const job = queue.shift();
		const runtime = method === 'RR' ? Math.min(job.remaining, Math.max(1, Math.trunc(quantum) || 1)) : job.remaining;
		segments.push({ id: job.id, start: time, end: time + runtime });
		time += runtime;
		job.remaining -= runtime;
		enqueue();
		if (job.remaining) queue.push(job);
		else {
			const elapsed = time - job.arrival;
			turnaround += elapsed;
			waiting += elapsed - job.burst;
			completed++;
		}
		frame(job.remaining ? 'timeslice' : 'complete');
	}
	return { segments, time, waiting: waiting / jobs.length, turnaround: turnaround / jobs.length };
}

export const mazeDefinition = {
	id: 'maze',
	version: '1.0.0',
	normalize(raw) {
		if (!raw || !Array.isArray(raw.walls) || raw.walls.length > mazeSize - 2) throw new Error('Invalid walls');
		return {
			walls: [...new Set(raw.walls.map((i) => integer(i, 1, mazeSize - 2, 'wall')))].sort((a, b) => a - b),
			method: choice(raw.method, ['BFS', 'DFS', 'A*'], 'search method'),
		};
	},
	execute(input, emit) {
		const result = solveMaze(new Set(input.walls), input.method, emit);
		return { path: result.path, explored: [...result.explored] };
	},
};

export const redDefinition = {
	id: 'red',
	version: '1.0.0',
	normalize(raw) {
		if (!raw) throw new Error('Invalid RED input');
		const min = integer(raw.min, 1, capacity - 2, 'min threshold');
		return {
			rate: integer(raw.rate, 0, 20, 'arrival rate'),
			min,
			max: integer(raw.max, min + 1, capacity - 1, 'max threshold'),
			probability: integer(raw.probability, 0, 100, 'probability'),
			seed: integer(raw.seed, 0, 4294967295, 'seed'),
			steps: integer(raw.steps, 1, 200, 'step count'),
		};
	},
	execute(input, emit) {
		const random = seededRandom(input.seed);
		let state = { ...initialQueue };
		emit('initial', state);
		for (let step = 0; step < input.steps; step++) {
			state = advanceRed(state, input, random);
			emit('tick', state);
		}
		return state;
	},
};

export const scheduleDefinition = {
	id: 'schedule',
	version: '1.0.0',
	normalize(raw) {
		if (!raw || !Array.isArray(raw.jobs) || raw.jobs.length < 1 || raw.jobs.length > 8)
			throw new Error('Invalid process count');
		const ids = new Set();
		const jobs = raw.jobs.map((p) => {
			if (!p || typeof p.id !== 'string' || !/^P[1-8]$/.test(p.id) || ids.has(p.id))
				throw new Error('Invalid process ID');
			ids.add(p.id);
			return { id: p.id, arrival: integer(p.arrival, 0, 50, 'arrival'), burst: integer(p.burst, 1, 20, 'burst') };
		});
		return {
			method: choice(raw.method, ['FCFS', 'SJF', 'RR'], 'scheduling method'),
			quantum: integer(raw.quantum, 1, 20, 'quantum'),
			jobs,
		};
	},
	execute(input, emit) {
		return schedule(input.method, input.quantum, input.jobs, emit);
	},
};

export function runMaze(input) {
	return runExperiment(mazeDefinition, input);
}
export function runRed(input) {
	return runExperiment(redDefinition, input);
}
export function runSchedule(input) {
	return runExperiment(scheduleDefinition, input);
}

export function parseJobs(text) {
	const rows = text.trim().split(/\n+/);
	if (!text.trim() || rows.length > 8) throw new Error('Enter 1–8 processes');
	return rows.map((row, i) => {
		const match = row.trim().match(/^(\d+)\s*[,， ]\s*(\d+)$/);
		if (!match) throw new Error('Expected arrival, burst');
		return {
			id: 'P' + (i + 1),
			arrival: integer(Number(match[1]), 0, 50, 'arrival'),
			burst: integer(Number(match[2]), 1, 20, 'burst'),
		};
	});
}
