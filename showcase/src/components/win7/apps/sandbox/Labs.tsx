import { useMemo, useState } from 'react';
import type { Translate } from '../../model';
import {
	capacity,
	defaultWalls,
	initialRed,
	mazeSize,
	mazeWidth,
	processes,
	service,
	runMaze,
	runRed,
	runSchedule,
	parseJobs,
	type Scheduling,
	type Search,
} from './experiment-definitions.mjs';
import { ReplayControls, useReplay } from './ReplayControls';

export function MazeLab({ t, active }: { t: Translate; active: boolean }) {
	const [walls, setWalls] = useState(defaultWalls);
	const [run, setRun] = useState<ReturnType<typeof runMaze>>();
	const replay = useReplay(run, active, true);
	const result = run?.frames[replay.cursor]?.state;
	const [method, setMethod] = useState<Search>();
	function edit(next: Set<number>) {
		setWalls(next);
		setRun(undefined);
		setMethod(undefined);
	}
	return (
		<>
			<p>
				{t(
					'点击格子切换墙壁，观察三种算法如何从 S 找到 G。',
					'Toggle walls and compare how three algorithms go from S to G.'
				)}
			</p>
			<div className="aero-lab-maze">
				{Array.from({ length: mazeSize }, (_, i) => {
					const endpoint = i === 0 ? 'S' : i === mazeSize - 1 ? 'G' : '';
					return endpoint ? (
						<span key={i} data-endpoint>
							{endpoint}
						</span>
					) : (
						<button
							key={i}
							type="button"
							data-cell={i}
							data-explored={result?.explored.includes(i)}
							data-path={result?.path.includes(i)}
							data-frontier={result?.frontier.includes(i)}
							aria-pressed={walls.has(i)}
							aria-label={t(
								`第 ${Math.floor(i / mazeWidth) + 1} 行，第 ${(i % mazeWidth) + 1} 列`,
								`Row ${Math.floor(i / mazeWidth) + 1}, column ${(i % mazeWidth) + 1}`
							)}
							onClick={() => {
								const next = new Set(walls);
								if (!next.delete(i)) next.add(i);
								edit(next);
							}}
						/>
					);
				})}
			</div>
			<div className="aero-links">
				{(['BFS', 'DFS', 'A*'] as const).map((m) => (
					<button
						type="button"
						key={m}
						aria-pressed={method === m}
						onClick={() => {
							setMethod(m);
							setRun(runMaze({ walls: [...walls], method: m }));
						}}
					>
						{m}
					</button>
				))}
				<button type="button" onClick={() => edit(new Set())}>
					{t('清空墙壁', 'Clear walls')}
				</button>
				<button type="button" onClick={() => edit(defaultWalls)}>
					{t('恢复默认', 'Restore default')}
				</button>
			</div>
			<p role="status">
				{result && (
					<>
						{replay.cursor < (run?.frames.length ?? 1) - 1
							? t('搜索进行中', 'Search in progress')
							: result.path.length
								? t(`路径：${result.path.length - 1} 步`, `Path: ${result.path.length - 1} steps`)
								: t('无可达路径', 'No path found')}
						{' · '}
						{t(`探索节点：${result.explored.length}`, `Explored nodes: ${result.explored.length}`)}
					</>
				)}
			</p>
			{run && <ReplayControls run={run} replay={replay} t={t} />}
		</>
	);
}

export function RedLab({ t, active }: { t: Translate; active: boolean }) {
	const [config, setConfig] = useState(initialRed);
	const [seed, setSeed] = useState(42);
	const [steps, setSteps] = useState(100);
	const run = useMemo(() => runRed({ ...config, seed, steps }), [config, seed, steps]);
	const replay = useReplay(run, active);
	const state = run.frames[replay.cursor].state;
	const controls: { key: keyof typeof initialRed; label: string; min: number; max: number; suffix?: string }[] = [
		{ key: 'rate', label: t('到达率（包/步）', 'Arrival rate (packets/step)'), min: 0, max: 20 },
		{ key: 'min', label: 'minₜₕ', min: 1, max: config.max - 1 },
		{ key: 'max', label: 'maxₜₕ', min: config.min + 1, max: capacity - 1 },
		{ key: 'probability', label: 'pₘₐₓ', min: 0, max: 100, suffix: '%' },
	];
	return (
		<>
			<p>
				{t(
					`每步最多发送 ${service} 包；队列满时尾丢弃，未满时由 EWMA 决定 RED 早期丢弃。`,
					`Each step serves up to ${service} packets. Full queues tail-drop; otherwise EWMA drives RED early drops.`
				)}
			</p>
			<div className="aero-lab-sliders">
				{controls.map(({ key, label, min, max, suffix }) => (
					<label key={key}>
						<span>
							{label}{' '}
							<output>
								{config[key]}
								{suffix}
							</output>
						</span>
						<input
							type="range"
							min={min}
							max={max}
							value={config[key]}
							onChange={(event) => setConfig({ ...config, [key]: event.target.valueAsNumber })}
						/>
					</label>
				))}
			</div>
			<div className="aero-lab-sliders">
				<label>
					{t('随机种子', 'Random seed')}
					<input
						type="number"
						min="0"
						max="4294967295"
						value={seed}
						onChange={(event) => {
							const n = event.target.valueAsNumber;
							if (Number.isInteger(n) && n >= 0 && n <= 4294967295) setSeed(n);
						}}
					/>
				</label>
				<label>
					{t('模拟步数', 'Simulation steps')} <output>{steps}</output>
					<input
						type="range"
						min="1"
						max="200"
						value={steps}
						onChange={(event) => setSteps(event.target.valueAsNumber)}
					/>
				</label>
			</div>
			<div className="aero-lab-queue">
				<svg
					viewBox="0 0 160 120"
					role="img"
					aria-label={t(
						`当前队列 ${state.depth}/${capacity}，平均 ${state.avg.toFixed(2)}`,
						`Queue ${state.depth}/${capacity}; average ${state.avg.toFixed(2)}`
					)}
				>
					<rect x="17" y="10" width="34" height="96" fill="#dce5ee" stroke="#4e7494" />
					<rect x="17" y={106 - state.depth * 4} width="34" height={state.depth * 4} fill="#327aaf" />
					<rect x="65" y="10" width="15" height="96" fill="#eae5ef" stroke="#765f87" />
					<rect x="65" y={106 - state.avg * 4} width="15" height={state.avg * 4} fill="#8665a4" />
					{(
						[
							['minₜₕ', config.min],
							['maxₜₕ', config.max],
						] as const
					).map(([label, value], i) => (
						<g key={label}>
							<line
								x1="10"
								x2="83"
								y1={106 - value * 4}
								y2={106 - value * 4}
								stroke="#26455d"
								strokeDasharray={i ? '4 2' : '2 2'}
							/>
							<line x1="83" x2={i ? 108 : 88} y1={106 - value * 4} y2={106 - value * 4} stroke="#26455d" />
							<text x={i ? 110 : 90} y={110 - value * 4} fontSize="8">
								{label}
							</text>
						</g>
					))}
				</svg>
				<dl className="aero-lab-stats">
					<div>
						<dt>{t('队列', 'Queue')}</dt>
						<dd>
							{state.depth}/{capacity}
						</dd>
					</div>
					<div>
						<dt>EWMA avg</dt>
						<dd>{state.avg.toFixed(2)}</dd>
					</div>
					<div data-category="accepted">
						<dt>{t('已入队', 'Enqueued')}</dt>
						<dd>{state.accepted}</dd>
					</div>
					<div data-category="early">
						<dt>{t('RED 随机早丢', 'RED random drops')}</dt>
						<dd>{state.early}</dd>
					</div>
					<div data-category="early">
						<dt>{t('RED 超阈丢弃', 'RED above-max drops')}</dt>
						<dd>{state.congestion}</dd>
					</div>
					<div data-category="tail">
						<dt>{t('满队尾丢', 'Full-queue tail drops')}</dt>
						<dd>{state.tail}</dd>
					</div>
				</dl>
			</div>
			<ReplayControls run={run} replay={replay} t={t} />
		</>
	);
}

const colors = ['#317aa4', '#a05a20', '#7661a9', '#327b69'];
export function SchedulerLab({ t, active }: { t: Translate; active: boolean }) {
	const [method, setMethod] = useState<Scheduling>('FCFS');
	const [quantum, setQuantum] = useState(2);
	const [jobs, setJobs] = useState(processes);
	const [draft, setDraft] = useState(() => processes.map((p) => p.arrival + ', ' + p.burst).join('\n'));
	const [error, setError] = useState(false);
	const run = useMemo(() => runSchedule({ method, quantum, jobs }), [method, quantum, jobs]);
	const replay = useReplay(run, active, true);
	const { segments, time, waiting, turnaround, completed } = run.frames[replay.cursor].state;
	const totalTime = run.result.time;
	return (
		<>
			<p>
				{t(
					'比较同一组进程的完成顺序与等待开销。',
					'Compare completion order and waiting times for the same processes.'
				)}
			</p>
			<form
				className="aero-lab-input"
				onSubmit={(event) => {
					event.preventDefault();
					try {
						setJobs(parseJobs(draft));
						setError(false);
					} catch {
						setError(true);
					}
				}}
			>
				<label>
					{t('每行：到达时间, 运行时间（1–8 个进程）', 'One row: arrival, burst (1–8 processes)')}
					<textarea rows={4} value={draft} maxLength={200} onChange={(event) => setDraft(event.target.value)} />
				</label>
				<button type="submit">{t('应用进程参数', 'Apply processes')}</button>
				{error && (
					<p role="alert">
						{t('输入无效：到达 0–50，运行 1–20，均为整数。', 'Invalid input: integer arrival 0–50, burst 1–20.')}
					</p>
				)}
			</form>
			<ul className="aero-lab-processes" aria-label={t('进程（到达/运行）', 'Processes (arrival/burst)')}>
				{jobs.map((p, i) => (
					<li key={p.id}>
						<i style={{ background: colors[i % colors.length] }} aria-hidden="true" />
						{p.id} {p.arrival}/{p.burst}
					</li>
				))}
			</ul>
			<div className="aero-links">
				{(['FCFS', 'SJF', 'RR'] as const).map((m) => (
					<button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)}>
						{m}
					</button>
				))}
			</div>
			{method === 'RR' && (
				<label className="aero-lab-quantum">
					{t('时间片', 'Time quantum')} <output>{quantum}</output>
					<input type="range" min="1" max="4" value={quantum} onChange={(e) => setQuantum(e.target.valueAsNumber)} />
				</label>
			)}
			<div className="aero-lab-timeline">
				<svg
					viewBox={`0 0 ${totalTime * 28 + 12} 57`}
					role="img"
					aria-label={t('进程调度甘特图', 'Scheduling Gantt chart')}
				>
					{segments.map(({ id, start, end }) => (
						<g key={start}>
							<title>
								{id}: {start}–{end}
							</title>
							<rect
								x={start * 28 + 6}
								y="4"
								width={(end - start) * 28}
								height="28"
								fill={id === 'idle' ? '#666' : colors[jobs.findIndex((p) => p.id === id) % colors.length]}
								stroke="#fff"
							/>
							<text textAnchor="middle" x={(start + end) * 14 + 6} y="22" fill="white" fontSize="11">
								{id}
							</text>
						</g>
					))}
					{Array.from({ length: totalTime + 1 }, (_, i) => (
						<g key={i}>
							<line x1={i * 28 + 6} x2={i * 28 + 6} y1="35" y2="39" stroke="currentColor" />
							{(i % Math.max(2, Math.ceil(totalTime / 16)) === 0 || i === totalTime) && (
								<text textAnchor="middle" x={i * 28 + 6} y="52" fill="currentColor" fontSize="10">
									{i}
								</text>
							)}
						</g>
					))}
				</svg>
			</div>
			<p role="status">
				{t('已完成', 'Completed')}: {completed}/{jobs.length} · {t('时刻', 'Time')}: {time} ·{' '}
				{t('已完成进程平均等待时间', 'Completed jobs mean waiting time')}: <strong>{waiting.toFixed(2)}</strong>
				{' · '}
				{t('已完成进程平均周转时间', 'Completed jobs mean turnaround time')}: <strong>{turnaround.toFixed(2)}</strong>
			</p>
			<ReplayControls run={run} replay={replay} t={t} />
		</>
	);
}
