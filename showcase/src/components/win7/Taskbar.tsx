import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { apps, labels, workstationLabel, type App, type Locale, type Translate } from './model';
import Icon from './Icons';
import ClockFlyout from './ClockFlyout';
import type { LabworkManifest } from '../../lib/labwork-manifest';
import { desktopSearchIndex, searchDesktop, type DesktopTarget } from './desktop-target';
import type { WindowState } from './WindowManager';

type Props = {
	t: Translate;
	lang: Locale;
	showDesktop: () => void;
	desktopShown: boolean;
	startScreensaver: () => void;
	balloon: boolean;
	closeBalloon: () => void;
	manifest: LabworkManifest;
	openTarget: (target: DesktopTarget) => void;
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
	onReturnRoom?: () => void;
};

export default function Taskbar({
	t,
	lang,
	showDesktop,
	desktopShown,
	startScreensaver,
	balloon,
	closeBalloon,
	manifest,
	openTarget,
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
	onReturnRoom,
}: Props) {
	const [start, setStart] = useState(false);
	const [query, setQuery] = useState('');
	const [choice, setChoice] = useState(0);
	const [clockOpen, setClockOpen] = useState(false);
	const clockButton = useRef<HTMLButtonElement>(null);
	const clockPanel = useRef<HTMLDivElement>(null);
	function dismissClock(restore = false) {
		setClockOpen(false);
		if (restore) clockButton.current?.focus();
	}
	useEffect(() => {
		if (!clockOpen) return;
		function outside(event: PointerEvent) {
			if (!(event.target instanceof Node)) return;
			if (!clockPanel.current?.contains(event.target) && !clockButton.current?.contains(event.target)) dismissClock();
		}
		function escape(event: KeyboardEvent) {
			if (event.key !== 'Escape' || event.defaultPrevented) return;
			event.preventDefault();
			dismissClock(true);
		}
		window.addEventListener('pointerdown', outside);
		window.addEventListener('keydown', escape, true);
		return () => {
			window.removeEventListener('pointerdown', outside);
			window.removeEventListener('keydown', escape, true);
		};
	}, [clockOpen]);
	const searchBox = useRef<HTMLInputElement>(null);
	const resultsId = useId();
	// Cache the normalized index across keystrokes; language only changes with its label.
	const directory = useMemo(() => desktopSearchIndex(manifest, t), [manifest, t]);
	const results = start ? searchDesktop(directory, query) : [];
	const searching = start && query.trim().length > 0;
	function choose(target: DesktopTarget) {
		setStart(false);
		openTarget(target);
	}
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
		searchBox.current?.focus();
		function dismiss(event: KeyboardEvent) {
			if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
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
					openTarget({ id });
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
				onClick={() => {
					if (!start) {
						dismissClock();
						setQuery('');
						setChoice(0);
					}
					setStart(!start);
				}}
			>
				<Icon name="start" />
			</button>
			<div id="aero-start-menu" className="aero-start-menu" ref={startPanel} data-room-layer hidden={!start}>
				<strong className="aero-user">
					<Icon name="user" /> HUAT-PC042 · Kerwin
				</strong>
				<div className="aero-start-links" hidden={searching}>
					{apps.filter((id) => id !== 'about').map(launchEntry)}
					<button type="button" onClick={wallpaper}>
						<Icon name="wallpaper" /> {t('切换壁纸', 'Switch wallpaper')}
					</button>
					<a
						href={manifest.workstation}
						target="_blank"
						rel="noopener noreferrer"
						title={t(...workstationLabel)}
						className="aero-start-workstation"
					>
						<Icon name="home" /> {t(...workstationLabel)}
					</a>
					<a href={manifest.source} target="_blank" rel="noopener noreferrer">
						<Icon name="github" /> {t('GitHub 源码', 'GitHub source')}
					</a>
					<button type="button" onClick={() => choose({ id: 'about' })}>
						<Icon name="about" /> {t('联系我 / 关于我', 'Contact / About me')}
					</button>
					<a href={manifest.email}>
						<Icon name="user" /> {t('邮件联系', 'Email me')}
					</a>
					<a href="/?mode=classic">{t('经典阅读', 'Classic reading')}</a>
					<button type="button" data-launch-games onClick={() => choose({ id: 'games' })}>
						<Icon name="games" /> {t(...labels.games)}
					</button>
					{launchEntry('cmd')}
					{launchEntry('paint')}
					{launchEntry('editor')}
					{launchEntry('calc')}
					{launchEntry('recycle')}
					<button
						type="button"
						onClick={() => {
							setStart(false);
							startScreensaver();
						}}
					>
						<Icon name="screensaver" /> {t('启动屏保', 'Screensaver')}
					</button>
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
				{searching && (
					<>
						<div
							id={resultsId}
							role="listbox"
							className="aero-start-results"
							aria-label={t('搜索结果', 'Search results')}
						>
							{results.map((result, index) => (
								<div
									id={`${resultsId}-${index}`}
									key={index}
									role="option"
									aria-selected={choice === index}
									onPointerMove={() => setChoice(index)}
									onMouseDown={(event) => event.preventDefault()}
									onClick={() => choose(result.target)}
								>
									<Icon name={result.target.id} />
									<span>
										<strong>{result.text}</strong>
										<small>{result.category}</small>
									</span>
								</div>
							))}
						</div>
						{!results.length && (
							<p role="status" className="aero-search-empty">
								{t('没有匹配的程序或文件。', 'No matching programs or files.')}
							</p>
						)}
					</>
				)}
				<input
					className="aero-start-search"
					ref={searchBox}
					type="text"
					role="combobox"
					aria-autocomplete="list"
					aria-expanded={searching}
					aria-controls={searching ? resultsId : undefined}
					aria-activedescendant={searching && results[choice] ? `${resultsId}-${choice}` : undefined}
					aria-label={t('搜索程序和文件', 'Search programs and files')}
					placeholder={t('搜索程序和文件', 'Search programs and files')}
					autoComplete="off"
					maxLength={100}
					value={query}
					onChange={(event) => {
						setQuery(event.target.value);
						setChoice(0);
					}}
					onKeyDown={(event) => {
						if (!results.length || event.nativeEvent.isComposing) return;
						if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
							event.preventDefault();
							const next = (choice + (event.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length;
							setChoice(next);
							document.getElementById(`${resultsId}-${next}`)?.scrollIntoView({ block: 'nearest' });
						} else if (event.key === 'Enter' && results[choice]) {
							event.preventDefault();
							choose(results[choice].target);
						}
					}}
				/>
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
				<div className="aero-network-anchor">
					<button
						type="button"
						onClick={() => {
							closeBalloon();
							launch('traffic');
						}}
						title={t(...labels.traffic)}
						aria-label={t(...labels.traffic)}
					>
						<Icon name="network" />
					</button>
					{balloon && (
						<div className="aero-balloon">
							<button
								type="button"
								aria-label={t('关闭网络通知', 'Dismiss network notification')}
								onClick={closeBalloon}
							>
								×
							</button>
							<div role="status">
								<strong>{t('HUAT-CS-LAB 网络', 'HUAT-CS-LAB Network')}</strong>
								<span>{t('已连接到机房局域网 (100 Mbps)', 'Connected to the lab network (100 Mbps)')}</span>
							</div>
						</div>
					)}
				</div>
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
				<button
					ref={clockButton}
					type="button"
					className="aero-clock"
					aria-label={t('日期和时间', 'Date and time')}
					aria-expanded={clockOpen}
					aria-controls="aero-clock-panel"
					title={time.toLocaleString()}
					onClick={() => {
						setStart(false);
						closeBalloon();
						setClockOpen(!clockOpen);
					}}
				>
					<time dateTime={time.toISOString()}>
						<span>{hhmm}</span>
						<span>{date}</span>
					</time>
				</button>
				{clockOpen && (
					<div id="aero-clock-panel" className="aero-clock-panel" data-room-layer ref={clockPanel}>
						<ClockFlyout lang={lang} onClose={() => dismissClock(true)} />
					</div>
				)}
				<button
					type="button"
					className="aero-show-desktop"
					aria-label={t('显示桌面', 'Show desktop')}
					title={t('显示桌面', 'Show desktop')}
					aria-pressed={desktopShown}
					onClick={showDesktop}
				/>
			</div>
		</footer>
	);
}
