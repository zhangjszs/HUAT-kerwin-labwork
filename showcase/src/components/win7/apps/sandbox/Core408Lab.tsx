import { useEffect, useState } from 'react';
import type { Translate } from '../../model';
import { coreExperiments, runCoreExperiment, type CoreExperiment } from './core408.mjs';
import { ReplayControls, useReplay } from './ReplayControls';

const courses = [
	['data-structures', '数据结构', 'Data structures'],
	['computer-organization', '计算机组成原理', 'Computer organization'],
	['operating-system', '操作系统', 'Operating systems'],
	['computer-network', '计算机网络', 'Computer networks'],
] as const;

function ValueView({ value }: { value: unknown }) {
	if (Array.isArray(value)) {
		if (!value.length) return <code>[]</code>;
		if (value.every((item) => item === null || typeof item !== 'object')) {
			return (
				<div className="aero-core408-cells">
					{value.map((item, index) => (
						<span key={index}>
							<small>{index}</small>
							<code>{JSON.stringify(item)}</code>
						</span>
					))}
				</div>
			);
		}
		return (
			<div className="aero-core408-rows">
				{value.map((item, index) => (
					<div key={index}>
						<small>{index}</small>
						<ValueView value={item} />
					</div>
				))}
			</div>
		);
	}
	if (value !== null && typeof value === 'object') {
		return (
			<dl>
				{Object.entries(value).map(([key, item]) => (
					<div key={key}>
						<dt>{key}</dt>
						<dd>
							<ValueView value={item} />
						</dd>
					</div>
				))}
			</dl>
		);
	}
	return <code>{JSON.stringify(value)}</code>;
}

function ExperimentPanel({ experiment, active, t }: { experiment: CoreExperiment; active: boolean; t: Translate }) {
	const [input, setInput] = useState(() => JSON.stringify(experiment.defaults, null, 2));
	const [run, setRun] = useState(() => runCoreExperiment(experiment.id, experiment.defaults));
	const [error, setError] = useState('');
	const replay = useReplay(run, active);
	const frame = run.frames[replay.cursor];
	const { example } = experiment;
	function runExample(values: Record<string, unknown>) {
		setInput(JSON.stringify(values, null, 2));
		setRun(runCoreExperiment(experiment.id, values));
		setError('');
	}
	return (
		<>
			<h3>{t(experiment.zh, experiment.en)}</h3>
			<p>
				{t(
					'教学算法模拟，不代表原始课程程序已复现。修改 JSON 参数后执行；结果与轨迹可导出。',
					'Teaching simulation, not a reproduction of archived code. Edit JSON input, run, and export the trace.'
				)}
			</p>
			{example && <p>{t(example.hintZh, example.hintEn)}</p>}
			<form
				className="aero-lab-input"
				onSubmit={(event) => {
					event.preventDefault();
					try {
						setRun(runCoreExperiment(experiment.id, JSON.parse(input)));
						setError('');
					} catch (err) {
						setError(err instanceof Error ? err.message : 'Invalid input');
					}
				}}
			>
				<label>
					{t('输入参数（JSON）', 'Input parameters (JSON)')}
					<textarea
						rows={8}
						maxLength={12000}
						spellCheck={false}
						value={input}
						onChange={(event) => setInput(event.target.value)}
					/>
				</label>
				<div className="aero-links">
					<button type="submit">{t('执行实验', 'Run experiment')}</button>
					{example && (
						<button type="button" onClick={() => runExample(example.input)}>
							{t(example.zh, example.en)}
						</button>
					)}
					<button type="button" onClick={() => runExample(experiment.defaults)}>
						{t('恢复示例', 'Restore example')}
					</button>
				</div>
				{error && (
					<p role="alert">
						{t('输入未通过校验；保留上一次有效运行。', 'Input rejected; previous valid run retained.')} {error}
					</p>
				)}
			</form>
			<ReplayControls run={run} replay={replay} t={t} />
			<section className="aero-core408-state" aria-label={t('当前状态', 'Current state')}>
				<h4>{t('当前状态', 'Current state')}</h4>
				<dl>
					{Object.entries(frame.state).map(([key, value]) => (
						<div key={key}>
							<dt>{key}</dt>
							<dd>
								<ValueView value={value} />
							</dd>
						</div>
					))}
				</dl>
				{replay.cursor === run.frames.length - 1 && (
					<>
						<h4>{t('最终结果', 'Final result')}</h4>
						<dl>
							{Object.entries(run.result).map(([key, value]) => (
								<div key={key}>
									<dt>{key}</dt>
									<dd>
										<ValueView value={value} />
									</dd>
								</div>
							))}
						</dl>
					</>
				)}
			</section>
			<a href={'/knowledge/#' + encodeURIComponent('simulation:' + experiment.id)}>
				{t('查看知识关联', 'Knowledge links')}
			</a>
			<a
				href={'/projects/' + experiment.course + '/' + (experiment.anchor ? '#lab-' + experiment.anchor : '')}
				target="_blank"
				rel="noopener noreferrer"
			>
				{t('查看相关课程档案', 'Related course archive')}
			</a>
		</>
	);
}

export default function Core408Lab({
	active,
	t,
	selection,
}: {
	active: boolean;
	t: Translate;
	selection?: { experiment?: string } | null;
}) {
	const requested = selection?.experiment;
	const [picked, setPicked] = useState(
		() => coreExperiments.find((item) => item.id === requested)?.id ?? coreExperiments[0].id
	);
	useEffect(() => {
		const target = coreExperiments.find((item) => item.id === selection?.experiment);
		if (target) setPicked(target.id);
	}, [selection]);
	const experiment = coreExperiments.find((item) => item.id === picked) ?? coreExperiments[0];
	return (
		<div className="aero-core408">
			<label>
				{t('课程实验', 'Course experiment')}
				<select value={experiment.id} onChange={(event) => setPicked(event.target.value)}>
					{courses.map(([id, zh, en]) => (
						<optgroup key={id} label={t(zh, en)}>
							{coreExperiments
								.filter((item) => item.course === id)
								.map((item) => (
									<option key={item.id} value={item.id}>
										{t(item.zh, item.en)}
									</option>
								))}
						</optgroup>
					))}
				</select>
			</label>
			<ExperimentPanel key={experiment.id} experiment={experiment} active={active} t={t} />
		</div>
	);
}
