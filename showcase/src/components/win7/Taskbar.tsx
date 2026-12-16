import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { labels, workstationLabel, type App, type Locale, type Translate } from './model';
import Icon from './Icons';
import ClockFlyout from './ClockFlyout';
import type { LabworkManifest } from '../../lib/labwork-manifest';
import { desktopSearchIndex, searchDesktop, type DesktopTarget } from './desktop-target';
import type { WindowState } from './WindowManager';
import { recentLabKey, recentLabName, type RecentLab } from './recent-labs';
import './taskbar-polish.css';

type Props = {
	t: Translate;
	recents: RecentLab[];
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
	recents,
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
	const [trayOpen, setTrayOpen] = useState(false);
	const trayButton = useRef<HTMLButtonElement>(null);
	const trayPanel = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!trayOpen) return;
		function outside(event: PointerEvent) {
			const target = event.target;
			if (target instanceof Node && !trayPanel.current?.contains(target) && !trayButton.current?.contains(target))
				setTrayOpen(false);
		}
		function escape(event: KeyboardEvent) {
			if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
			event.preventDefault();
			setTrayOpen(false);
			trayButton.current?.focus();
		}
		window.addEventListener('pointerdown', outside);
		window.addEventListener('keydown', escape, true);
		return () => {
			window.removeEventListener('pointerdown', outside);
			window.removeEventListener('keydown', escape, true);
		};
	}, [trayOpen]);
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
	function launchEntry(id: App, caption?: string) {
		return (
			<button
				key={id}
				data-launch-games={id === 'games' ? true : undefined}
				type="button"
				onClick={() => {
					setStart(false);
					openTarget({ id });
				}}
			>
				<Icon name={id} /> <span>{caption ?? t(...labels[id])}</span>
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
						setTrayOpen(false);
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
					<section className="aero-start-programs" aria-label={t('程序和实验', 'Programs and experiments')}>
						<h2>{t('常用程序', 'Programs')}</h2>
						{launchEntry('labs')}
						{launchEntry('editor')}
						{launchEntry('calc')}
						<h2>{t('最近打开的实验', 'Recent experiments')}</h2>
						{recents.length ? (
							recents.map((target) => (
								<button type="button" key={recentLabKey(target)} onClick={() => choose(target)}>
									<Icon name={target.id} /> <span>{recentLabName(target, manifest, t)}</span>
								</button>
							))
						) : (
							<p className="aero-start-empty">
								{t('打开实验或课程后，会在这里显示。', 'Opened experiments and courses appear here.')}
							</p>
						)}
						<details className="aero-all-programs">
							<summary>{t('所有程序', 'All programs')}</summary>
							{launchEntry('games')}
							{launchEntry('cmd')}
							{launchEntry('paint')}
							{launchEntry('recycle')}
							{launchEntry('traffic')}
							<button
								type="button"
								onClick={() => {
									setStart(false);
									startScreensaver();
								}}
							>
								<Icon name="screensaver" /> <span>{t('启动屏保', 'Screensaver')}</span>
							</button>
						</details>
					</section>
					<section className="aero-start-places" aria-label={t('位置和系统', 'Places and system')}>
						<h2>{t('位置和系统', 'Places and system')}</h2>
						{launchEntry('explorer', t('计算机', 'Computer'))}
						{launchEntry('reader', t('课程资料', 'Course material'))}
						{launchEntry('system', t('系统', 'System'))}
						<a href="/knowledge/">
							<Icon name="reader" /> <span>{t('知识图谱', 'Knowledge graph')}</span>
						</a>
						<a href="/?mode=classic">
							<Icon name="reader" />
							<span>{t('经典阅读', 'Classic reading')}</span>
						</a>
						<a href={manifest.engineeringLab} target="_blank" rel="noopener noreferrer" title={t(...workstationLabel)}>
							<Icon name="workstation" />{' '}
							<span>
								{t('现代工程工作站', 'Modern engineering workstation')}
								<small>Kerwin Lab OS.exe</small>
							</span>
						</a>
						<a href={manifest.source} target="_blank" rel="noopener noreferrer">
							<Icon name="github" /> <span>{t('GitHub 源码', 'GitHub source')}</span>
						</a>
						{launchEntry('about', t('联系我 / 关于我', 'Contact / About me'))}
						<a href={manifest.email}>
							<Icon name="user" /> <span>{t('邮件联系', 'Email me')}</span>
						</a>
						{onReturnRoom && (
							<button
								type="button"
								onClick={() => {
									setStart(false);
									onReturnRoom();
								}}
							>
								<Icon name="explorer" /> <span>{t('退回 3D 机房', 'Return to 3D lab')}</span>
							</button>
						)}
					</section>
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
				<button
					ref={trayButton}
					type="button"
					className="aero-tray-overflow"
					title={t('更多托盘选项', 'More tray options')}
					aria-label={t('更多托盘选项', 'More tray options')}
					aria-expanded={trayOpen}
					aria-controls="aero-tray-options"
					onClick={() => {
						setStart(false);
						dismissClock();
						closeBalloon();
						setTrayOpen(!trayOpen);
					}}
				>
					<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
						<path d="m2.5 7.5 3.5-3 3.5 3" stroke="currentColor" strokeWidth="1.4" />
					</svg>
				</button>
				<div
					id="aero-tray-options"
					className="aero-tray-options"
					data-room-layer
					ref={trayPanel}
					hidden={!trayOpen}
					role="group"
					aria-label={t('机房设置', 'Lab settings')}
				>
					<strong>{t('机房设置', 'Lab settings')}</strong>
					<button type="button" onClick={language}>
						<Icon name="user" /> <span>{t('语言 · 切换到 English', 'Language · Switch to 中文')}</span>
					</button>
					<button type="button" onClick={theme} aria-pressed={!dark}>
						<Icon name="lamp" /> <span>{t('机房灯光', 'Room lights')}</span>
					</button>
					<button type="button" onClick={scanlines} aria-pressed={scan}>
						<Icon name="scan" /> <span>{t('CRT 扫描线', 'CRT scanlines')}</span>
					</button>
					<button type="button" onClick={wallpaper}>
						<Icon name="wallpaper" /> <span>{t('切换壁纸', 'Switch wallpaper')}</span>
					</button>
					<button
						type="button"
						aria-pressed={focus}
						onClick={() => {
							setTrayOpen(false);
							toggleFocus();
						}}
					>
						<Icon name="focus" /> <span>{t('聚焦屏幕', 'Focus screen')}</span>
					</button>
					<a href="/?mode=classic">
						<Icon name="reader" /> <span>{t('经典阅读', 'Classic reading')}</span>
					</a>
					{onReturnRoom && (
						<button
							type="button"
							onClick={() => {
								setTrayOpen(false);
								onReturnRoom();
							}}
						>
							<Icon name="explorer" /> <span>{t('退回 3D 机房', 'Return to 3D lab')}</span>
						</button>
					)}
				</div>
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
					ref={clockButton}
					type="button"
					className="aero-clock"
					aria-label={t('日期和时间', 'Date and time')}
					aria-expanded={clockOpen}
					aria-controls="aero-clock-panel"
					title={time.toLocaleString()}
					onClick={() => {
						setStart(false);
						setTrayOpen(false);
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
