export const mazeWidth = 7;
export const mazeSize = 35;
export const defaultWalls = new Set(
	['S..#...', '##.#.#.', '.......', '.#.#.#.', '...#..G']
		.join('')
		.split('')
		.flatMap((cell, index) => (cell === '#' ? [index] : []))
);
export type Search = 'BFS' | 'DFS' | 'A*';

export function solveMaze(walls: ReadonlySet<number>, method: Search) {
	const goal = mazeSize - 1;
	const distance = new Map([[0, 0]]);
	const previous = new Map<number, number>();
	const explored = new Set<number>();
	const queue = [0];
	const row = (i: number) => Math.floor(i / mazeWidth);
	const column = (i: number) => i % mazeWidth;
	const heuristic = (i: number) => row(goal) - row(i) + column(goal) - column(i);
	while (queue.length) {
		if (method === 'A*') queue.sort((a, b) => distance.get(a)! + heuristic(a) - distance.get(b)! - heuristic(b));
		const current = (method === 'DFS' ? queue.pop() : queue.shift())!;
		explored.add(current);
		if (current === goal) {
			const path = [goal];
			while (path.at(-1) !== 0) path.push(previous.get(path.at(-1)!)!);
			return { path: path.reverse(), explored };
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
			const length = distance.get(current)! + 1;
			if (distance.has(next) && (method !== 'A*' || distance.get(next)! <= length)) continue;
			previous.set(next, current);
			if (!distance.has(next)) queue.push(next);
			distance.set(next, length);
		}
	}
	return { path: [] as number[], explored };
}

export const capacity = 24;
export const service = 3;
export const initialQueue = { depth: 0, avg: 0, accepted: 0, early: 0, congestion: 0, tail: 0 };
export const initialRed = { rate: 5, min: 4, max: 12, probability: 25 };

export function advanceRed(
	state: typeof initialQueue,
	settings: typeof initialRed,
	random: () => number = Math.random
) {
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

export const processes = [
	{ id: 'P1', arrival: 0, burst: 7 },
	{ id: 'P2', arrival: 2, burst: 4 },
	{ id: 'P3', arrival: 4, burst: 1 },
	{ id: 'P4', arrival: 5, burst: 4 },
];
export type Scheduling = 'FCFS' | 'SJF' | 'RR';
export function schedule(method: Scheduling, quantum: number) {
	const future = processes.map((p) => ({ ...p, remaining: p.burst }));
	const queue: typeof future = [];
	const segments: { id: string; start: number; end: number }[] = [];
	let time = 0;
	let turnaround = 0;
	let waiting = 0;
	const enqueue = () => {
		while (future[0]?.arrival <= time) queue.push(future.shift()!);
	};
	while (future.length || queue.length) {
		enqueue();
		if (!queue.length) {
			const end = future[0].arrival;
			segments.push({ id: 'idle', start: time, end });
			time = end;
			enqueue();
		}
		if (method === 'SJF') queue.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
		const job = queue.shift()!;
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
		}
	}
	return { segments, time, waiting: waiting / processes.length, turnaround: turnaround / processes.length };
}
