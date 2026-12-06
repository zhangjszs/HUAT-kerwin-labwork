import { useEffect, useState } from 'react';
import type { Translate } from './model';

export default function BootSplash({
	t,
	ready,
	begin,
	finish,
}: {
	t: Translate;
	ready: boolean;
	begin: () => void;
	finish: () => void;
}) {
	const [phase, setPhase] = useState<'bios' | 'starting' | 'fade'>('bios');
	const [minimum, setMinimum] = useState(false);
	useEffect(() => {
		const media = matchMedia('(prefers-reduced-motion: reduce)');
		function reduce() {
			if (media.matches) finish();
		}
		media.addEventListener('change', reduce);
		reduce();
		const bios = window.setTimeout(() => setPhase((current) => (current === 'bios' ? 'starting' : current)), 500);
		const max = window.setTimeout(finish, 4400);
		return () => {
			clearTimeout(bios);
			clearTimeout(max);
			media.removeEventListener('change', reduce);
		};
	}, [finish]);
	useEffect(() => {
		if (phase !== 'starting') return;
		const sceneTimer = window.setTimeout(begin, 110);
		const minimumTimer = window.setTimeout(() => setMinimum(true), 900);
		return () => {
			clearTimeout(sceneTimer);
			clearTimeout(minimumTimer);
		};
	}, [phase, begin]);
	useEffect(() => {
		if (!ready || !minimum) return;
		setPhase('fade');
		const timer = window.setTimeout(finish, 240);
		return () => clearTimeout(timer);
	}, [ready, minimum, finish]);
	return (
		<div className="labos-boot" data-phase={phase}>
			{phase === 'bios' ? (
				<p className="labos-bios">
					HUAT CS-LAB BIOS v2.4
					<br />
					Checking Labwork Archive (27 pages)... OK
				</p>
			) : (
				<>
					<div className="labos-orbs" aria-hidden="true">
						<i />
						<i />
						<i />
						<i />
					</div>
					<p role="status">{t('正在启动 HUAT LabOS…', 'Starting HUAT LabOS…')}</p>
				</>
			)}
			<button type="button" onClick={finish}>
				{t('跳过', 'Skip')}
			</button>
		</div>
	);
}
