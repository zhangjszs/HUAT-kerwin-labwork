import { useEffect, useRef, useState } from 'react';
import { apps, labels, workstationLabel, type App, type Translate } from './model';
import Icon from './Icons';
import type { WindowState } from './WindowManager';

type Props = {
	t: Translate;
	windows: WindowState[];
	active?: App;
	launch: (id: App) => void;
	task: (id: App) => void;
	dark: boolean;
	theme: () => void;
	language: () => void;
	scan: boolean;
	scanlines: () => void;
	focus: boolean;
	toggleFocus: () => void;
	muted: boolean;
	toggleMute: () => void;
	wallpaper: () => void;
	homepage: string;
	onReturnRoom?: () => void;
};

export default function Taskbar({
	t,
	windows,
	active,
	launch,
	task,
	dark,
	theme,
	language,
	scan,
	scanlines,
	focus,
	toggleFocus,
	muted,
	toggleMute,
	wallpaper,
	homepage,
	onReturnRoom,
}: Props) {
	const [start, setStart] = useState(false);
	const [time, setTime] = useState(() => new Date());
	useEffect(() => {
		let timer = 0;
		function tick() {
			const now = new Date();
			setTime(now);
			timer = window.setTimeout(tick, 60000 - (now.getTime() % 60000));
		}
		tick();
		return () => window.clearTimeout(timer);
	}, []);
	const hhmm = time.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
	const date = `${time.getFullYear()}/${String(time.getMonth() + 1).padStart(2, '0')}/${String(time.getDate()).padStart(2, '0')}`;
	const startButton = useRef<HTMLButtonElement>(null);
	const startPanel = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!start) return;
		startPanel.current?.querySelector('button')?.focus();
		function dismiss(event: KeyboardEvent) {
			if (event.key === 'Escape' && !event.defaultPrevented) {
				event.preventDefault();
				setStart(false);
				startButton.current?.focus();
			}
		}
		function outside(event: PointerEvent) {
			const target = event.target as Node | null;
			if (target && !startPanel.current?.contains(target) && !startButton.current?.contains(target)) setStart(false);
		}
		window.addEventListener('keydown', dismiss, true);
		window.addEventListener('pointerdown', outside);
		return () => {
			window.removeEventListener('keydown', dismiss, true);
			window.removeEventListener('pointerdown', outside);
		};
	}, [start]);
	function launchEntry(id: App) {
		return (
			<button
				key={id}
				type="button"
				onClick={() => {
					setStart(false);
					launch(id);
				}}
			>
				<Icon name={id} /> {t(...labels[id])}
			</button>
		);
	}
	return (
		<footer className="aero-taskbar">
			<button
				ref={startButton}
				type="button"
				className="aero-start"
				aria-label={t('开始', 'Start')}
				aria-expanded={start}
				aria-controls="aero-start-menu"
				onClick={() => setStart(!start)}
			>
				<Icon name="start" />
			</button>
			<div id="aero-start-menu" className="aero-start-menu" ref={startPanel} data-room-layer hidden={!start}>
				<strong className="aero-user">
					<Icon name="user" /> HUAT-PC042 · Kerwin
				</strong>
				{apps.map(launchEntry)}
				<button type="button" onClick={wallpaper}>
					<Icon name="wallpaper" /> {t('切换壁纸', 'Switch wallpaper')}
				</button>
				<a
					href={homepage}
					target="_blank"
					rel="noopener noreferrer"
					title={t(...workstationLabel)}
					className="aero-start-workstation"
				>
					<Icon name="home" /> {t(...workstationLabel)}
				</a>
				<a href="/?mode=classic">{t('经典阅读', 'Classic reading')}</a>
				{launchEntry('system')}
				{launchEntry('traffic')}
				{onReturnRoom && (
					<button
						type="button"
						onClick={() => {
							setStart(false);
							onReturnRoom();
						}}
					>
						<Icon name="explorer" /> {t('退回 3D 机房', 'Return to 3D lab')}
					</button>
				)}
			</div>
			<div className="aero-tasks" aria-label={t('打开的窗口', 'Open windows')}>
				{windows.map((win) => (
					<button
						key={win.id}
						type="button"
						onClick={() => task(win.id)}
						data-task={win.id}
						aria-label={t(...labels[win.id])}
						aria-pressed={active === win.id}
						title={t(...labels[win.id])}
					>
						<Icon name={win.id} /> <span>{t(...labels[win.id])}</span>
					</button>
				))}
			</div>
			<div className="aero-tray" aria-label={t('系统托盘', 'System tray')}>
				{onReturnRoom && (
					<button
						type="button"
						onClick={onReturnRoom}
						title={t('退回 3D 机房', 'Return to 3D lab')}
						aria-label={t('退回 3D 机房', 'Return to 3D lab')}
					>
						<Icon name="explorer" />
					</button>
				)}
				<button
					type="button"
					onClick={() => launch('traffic')}
					title={t(...labels.traffic)}
					aria-label={t(...labels.traffic)}
				>
					<Icon name="network" />
				</button>
				<button type="button" onClick={language} title={t('切换语言', 'Switch language')}>
					{t('EN', '中文')}
				</button>
				<button type="button" onClick={theme} aria-pressed={dark} title={t('切换机房灯光', 'Toggle room lighting')}>
					<Icon name="lamp" />
				</button>
				<button type="button" onClick={scanlines} aria-pressed={scan} title={t('CRT 扫描线', 'CRT scanlines')}>
					<Icon name="scan" />
				</button>
				<button type="button" onClick={toggleFocus} aria-pressed={focus} title={t('聚焦屏幕', 'Focus screen')}>
					<Icon name="focus" />
				</button>
				<button
					type="button"
					data-sound-toggle
					title={t('静音', 'Mute')}
					aria-label={t('静音', 'Mute')}
					aria-pressed={muted}
					onClick={toggleMute}
				>
					<Icon name={muted ? 'mute' : 'volume'} />
				</button>
				<button
					type="button"
					title={t('切换壁纸', 'Switch wallpaper')}
					aria-label={t('切换壁纸', 'Switch wallpaper')}
					onClick={wallpaper}
				>
					<Icon name="wallpaper" />
				</button>
				<a href="/?mode=classic" title={t('经典阅读', 'Classic reading')}>
					{t('经典', 'Classic')}
				</a>
				<time className="aero-clock" dateTime={time.toISOString()} title={time.toLocaleString()}>
					<span>{hhmm}</span>
					<span>{date}</span>
				</time>
			</div>
		</footer>
	);
}
