import { useEffect, useState } from 'react';
import type { Translate } from '../../model';
import {
	advanceRed,
	capacity,
	defaultWalls,
	initialQueue,
	initialRed,
	mazeSize,
	mazeWidth,
	processes,
	schedule,
	service,
	solveMaze,
	type Scheduling,
	type Search,
} from './algorithms';

export function MazeLab({ t }: { t: Translate }) {
	const [walls, setWalls] = useState(defaultWalls);
	const [result, setResult] = useState<ReturnType<typeof solveMaze>>();
	const [method, setMethod] = useState<Search>();
	function edit(next: Set<number>) {
		setWalls(next);
		setResult(undefined);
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
							data-explored={result?.explored.has(i)}
							data-path={result?.path.includes(i)}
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
							setResult(solveMaze(walls, m));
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
						{result.path.length
							? t(`路径：${result.path.length - 1} 步`, `Path: ${result.path.length - 1} steps`)
							: t('无可达路径', 'No path found')}
						{' · '}
						{t(`探索节点：${result.explored.size}`, `Explored nodes: ${result.explored.size}`)}
					</>
				)}
			</p>
		</>
	);
}

export function RedLab({ t, active }: { t: Translate; active: boolean }) {
	const [config, setConfig] = useState(initialRed);
	const [state, setState] = useState(initialQueue);
	const [running, setRunning] = useState(false);
	useEffect(() => {
		if (!active || !running) return;
		const interval = window.setInterval(() => setState((current) => advanceRed(current, config)), 450);
		return () => window.clearInterval(interval);
	}, [active, running, config]);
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
			<div className="aero-links">
				<button type="button" onClick={() => setRunning(!running)}>
					{running ? t('暂停', 'Pause') : t('开始', 'Start')}
				</button>
				<button type="button" disabled={running} onClick={() => setState((current) => advanceRed(current, config))}>
					{t('单步', 'Step')}
				</button>
				<button
					type="button"
					onClick={() => {
						setRunning(false);
						setState(initialQueue);
					}}
				>
					{t('重置', 'Reset')}
				</button>
			</div>
		</>
	);
}

const colors = ['#317aa4', '#a05a20', '#7661a9', '#327b69'];
export function SchedulerLab({ t }: { t: Translate }) {
	const [method, setMethod] = useState<Scheduling>('FCFS');
	const [quantum, setQuantum] = useState(2);
	const { segments, time, waiting, turnaround } = schedule(method, quantum);
	return (
		<>
			<p>
				{t(
					'比较同一组进程的完成顺序与等待开销。',
					'Compare completion order and waiting times for the same processes.'
				)}
			</p>
			<ul className="aero-lab-processes" aria-label={t('进程（到达/运行）', 'Processes (arrival/burst)')}>
				{processes.map((p, i) => (
					<li key={p.id}>
						<i style={{ background: colors[i] }} aria-hidden="true" />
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
				<svg viewBox={`0 0 ${time * 28 + 12} 57`} role="img" aria-label={t('进程调度甘特图', 'Scheduling Gantt chart')}>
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
								fill={colors[processes.findIndex((p) => p.id === id)] ?? '#666'}
								stroke="#fff"
							/>
							<text textAnchor="middle" x={(start + end) * 14 + 6} y="22" fill="white" fontSize="11">
								{id}
							</text>
						</g>
					))}
					{Array.from({ length: time + 1 }, (_, i) => (
						<g key={i}>
							<line x1={i * 28 + 6} x2={i * 28 + 6} y1="35" y2="39" stroke="currentColor" />
							{(i % 2 === 0 || i === time) && (
								<text textAnchor="middle" x={i * 28 + 6} y="52" fill="currentColor" fontSize="10">
									{i}
								</text>
							)}
						</g>
					))}
				</svg>
			</div>
			<p role="status">
				{t('平均等待时间', 'Average waiting time')}: <strong>{waiting.toFixed(2)}</strong>
				{' · '}
				{t('平均周转时间', 'Average turnaround time')}: <strong>{turnaround.toFixed(2)}</strong>
			</p>
		</>
	);
}
