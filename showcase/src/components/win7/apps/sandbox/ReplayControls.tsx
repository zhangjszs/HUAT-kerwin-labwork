import { useEffect, useState } from 'react';
import type { Translate } from '../../model';
import { replayCursor, serializeRun, type ExperimentRun } from './experiment-runtime.mjs';

export function useReplay(run: ExperimentRun<unknown, unknown, unknown> | undefined, active: boolean, atEnd = false) {
	const count = run?.frames.length ?? 0;
	const [state, setState] = useState(() => ({ run, cursor: atEnd ? Math.max(0, count - 1) : 0, playing: false }));
	const current = state.run === run ? state : { run, cursor: atEnd ? Math.max(0, count - 1) : 0, playing: false };
	const cursor = replayCursor(current.cursor, count, 'clamp');
	const playing = current.playing;
	useEffect(() => {
		if (!active || !playing || cursor >= count - 1) return;
		const timer = window.setTimeout(() => {
			const next = replayCursor(cursor, count, 'next');
			setState({ run, cursor: next, playing: next < count - 1 });
		}, 450);
		return () => window.clearTimeout(timer);
	}, [active, playing, cursor, count, run]);
	return {
		cursor,
		playing,
		seek(value: number) {
			setState({ run, cursor: replayCursor(value, count, 'clamp'), playing: false });
		},
		toggle() {
			setState({ run, cursor: cursor >= count - 1 && !playing ? 0 : cursor, playing: !playing && count > 1 });
		},
	};
}

export function ReplayControls({
	run,
	replay,
	t,
}: {
	run: ExperimentRun<unknown, unknown, unknown>;
	replay: ReturnType<typeof useReplay>;
	t: Translate;
}) {
	const count = run.frames.length;
	const { cursor, playing, seek, toggle } = replay;
	function download() {
		const blob = new Blob([serializeRun(run)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = run.experimentId + '-experiment.json';
		document.body.append(anchor);
		anchor.click();
		anchor.remove();
		window.setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
	return (
		<section className="aero-lab-replay" aria-label={t('实验回放', 'Experiment replay')}>
			<div className="aero-links">
				<button type="button" onClick={() => seek(0)} disabled={cursor === 0 && !playing}>
					{t('回到起点', 'First')}
				</button>
				<button type="button" onClick={() => seek(cursor - 1)} disabled={cursor === 0}>
					{t('上一步', 'Previous')}
				</button>
				<button type="button" onClick={toggle} disabled={count < 2}>
					{playing ? t('暂停', 'Pause') : t('播放', 'Play')}
				</button>
				<button type="button" onClick={() => seek(cursor + 1)} disabled={cursor >= count - 1}>
					{t('下一步', 'Next')}
				</button>
				<button type="button" onClick={() => seek(count - 1)} disabled={cursor >= count - 1}>
					{t('最后一步', 'Last')}
				</button>
				<button type="button" onClick={download}>
					{t('导出完整实验 JSON', 'Export full run JSON')}
				</button>
			</div>
			<label>
				{t('回放进度', 'Replay progress')}{' '}
				<output>
					{cursor}/{count - 1}
				</output>
				<input
					type="range"
					min="0"
					max={count - 1}
					value={cursor}
					onChange={(event) => seek(event.target.valueAsNumber)}
				/>
			</label>
			<small>
				{t('事件', 'Event')}: {run.frames[cursor]?.label}
			</small>
		</section>
	);
}
