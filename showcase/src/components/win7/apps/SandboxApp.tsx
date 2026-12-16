import { useEffect, useId, useRef, useState } from 'react';
import type { RecentLab } from '../recent-labs';
import type { Translate } from '../model';
import { labTabs, type LabTab } from '../desktop-target';
import type { ArchiveFrame as SharedArchiveFrame } from './ReaderApp';
import { MazeLab, RedLab, SchedulerLab } from './sandbox/Labs';
import Core408Lab from './sandbox/Core408Lab';
import './sandbox/labs.css';

export default function SandboxApp({
	selection,
	recordRecent,
	t,
	focus,
	escape,
	visible,
	ArchiveFrame,
}: {
	t: Translate;
	recordRecent: (target: RecentLab) => void;
	selection?: { tab?: LabTab; experiment?: string } | null;
	focus: () => void;
	escape: () => void;
	visible: boolean;
	ArchiveFrame: typeof SharedArchiveFrame;
}) {
	const [tab, setTab] = useState(() => (selection?.tab ? labTabs.indexOf(selection.tab) : 0));
	const [reader, setReader] = useState(false);
	const [visited, setVisited] = useState([tab]);
	const id = useId();
	useEffect(() => {
		if (visible && labTabs[tab]) recordRecent({ id: 'labs', tab: labTabs[tab] });
	}, [visible, tab, recordRecent]);
	const tabs = useRef<Array<HTMLButtonElement | null>>([]);
	const courseButton = useRef<HTMLButtonElement>(null);
	const backButton = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (reader) backButton.current?.focus();
	}, [reader]);
	const labs = [
		{ name: t('迷宫寻路', 'Maze pathfinding'), url: '/deep-dives/maze-algorithms/' },
		{ name: t('RED 队列', 'RED queue'), url: '/deep-dives/red-congestion-control/' },
		{ name: t('进程调度', 'OS scheduling'), url: '/projects/operating-system/' },
		{ name: t('408 核心实验', '408 core labs'), url: '/projects/' },
	];
	useEffect(() => {
		if (selection?.tab) open(labTabs.indexOf(selection.tab));
	}, [selection]);
	function open(next: number) {
		setTab(next);
		setReader(false);
		setVisited((past) => (past.includes(next) ? past : [...past, next]));
	}
	return (
		<div className="aero-lab aero-labs">
			<div
				className="aero-lab-tabs"
				role="tablist"
				aria-label={t('课程实验', 'Course experiments')}
				onKeyDown={(event) => {
					const next =
						event.key === 'ArrowLeft'
							? (tab + labs.length - 1) % labs.length
							: event.key === 'ArrowRight'
								? (tab + 1) % labs.length
								: event.key === 'Home'
									? 0
									: event.key === 'End'
										? labs.length - 1
										: null;
					if (next === null) return;
					event.preventDefault();
					open(next);
					tabs.current[next]?.focus();
				}}
			>
				{labs.map(({ name, url }, i) => (
					<button
						key={url}
						type="button"
						ref={(node) => {
							tabs.current[i] = node;
						}}
						id={`${id}-lab-tab-${i}`}
						role="tab"
						aria-selected={i === tab}
						aria-controls={`${id}-lab-panel-${i}`}
						tabIndex={i === tab ? 0 : -1}
						onClick={() => open(i)}
					>
						{name}
					</button>
				))}
			</div>
			{labs.map(({ name, url }, i) => (
				<section
					key={url}
					className="aero-lab-panel"
					role="tabpanel"
					id={`${id}-lab-panel-${i}`}
					aria-labelledby={`${id}-lab-tab-${i}`}
					hidden={i !== tab}
				>
					{visited.includes(i) && (
						<div hidden={reader && i === tab}>
							{i === 0 ? (
								<MazeLab t={t} active={visible && i === tab && !reader} />
							) : i === 1 ? (
								<RedLab t={t} active={visible && i === tab && !reader} />
							) : i === 2 ? (
								<SchedulerLab t={t} active={visible && i === tab && !reader} />
							) : (
								<Core408Lab
									t={t}
									active={visible && i === tab && !reader}
									selection={selection?.tab === 'core408' ? selection : null}
								/>
							)}
						</div>
					)}
					{i === tab &&
						i !== 3 &&
						(reader ? (
							<div className="aero-lab-reader">
								<div className="aero-links">
									<button
										type="button"
										ref={backButton}
										onClick={() => {
											setReader(false);
											requestAnimationFrame(() => courseButton.current?.focus());
										}}
									>
										{t('← 返回实验', '← Back to experiment')}
									</button>
									<button type="button" onClick={focus}>
										{t('聚焦阅读', 'Focus reading')}
									</button>
									<a href={url} target="_blank" rel="noopener noreferrer">
										{t('新标签打开 ↗', 'Open in new tab ↗')}
									</a>
								</div>
								<ArchiveFrame url={url} title={name} escape={escape} />
							</div>
						) : (
							<footer className="aero-links aero-lab-footer">
								<button ref={courseButton} type="button" onClick={() => setReader(true)}>
									{t('窗口内读专题', 'Read course notes here')}
								</button>
								<a href={url} target="_blank" rel="noopener noreferrer">
									{t('新标签打开 ↗', 'Open in new tab ↗')}
								</a>
							</footer>
						))}
				</section>
			))}
		</div>
	);
}
