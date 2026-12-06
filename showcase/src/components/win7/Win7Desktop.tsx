import { lazy, Suspense, useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import type { LabworkManifest } from '../../lib/labwork-manifest';
import { apps, labels, readPreferences, type App, type Translate } from './model';
import Taskbar from './Taskbar';
import type { DesktopTarget } from './desktop-target';
import { addRecentLab, readRecentLabs, writeRecentLabs, type RecentLab } from './recent-labs';
import DesktopContextMenu, { type MenuPoint } from './DesktopContextMenu';
import { workspacePoint } from './workspace-point';
import { useMarquee } from './use-marquee';
import {
	deleteUserFile,
	emptyRecycleBin,
	loadUserFiles,
	persistUserFiles,
	restoreUserFile,
	saveUserFile,
	type UserFile,
} from './user-files';
import Icon from './Icons';
import BootSplash from './BootSplash';
import { rememberBoot } from './boot-session';
import { createSounds, storedMute } from './sound';
import WindowManager, { type WindowState } from './WindowManager';
import ExplorerApp from './apps/ExplorerApp';
import ReaderApp, { ArchiveFrame } from './apps/ReaderApp';
import CrtSceneIsland from '../crt/CrtSceneIsland';
import RoomHud from './RoomHud';
import './room.css';
import './win7-aero.css';
import './snap.css';
import './desktop-extras.css';

const noop = () => {};
const EditorApp = lazy(() => import('./apps/EditorApp'));
const CalculatorApp = lazy(() => import('./apps/CalculatorApp'));
const RecycleBinApp = lazy(() => import('./apps/RecycleBinApp'));
const Screensaver = lazy(() => import('./Screensaver'));
const CmdApp = lazy(() => import('./apps/CmdApp'));
const PaintApp = lazy(() => import('./apps/PaintApp'));
const GamesApp = lazy(() => import('./apps/games/GamesApp'));
const NotepadApp = lazy(() => import('./apps/NotepadApp'));
const SystemInfoApp = lazy(() => import('./apps/SystemInfoApp'));
const TrafficApp = lazy(() => import('./apps/TrafficApp'));
const SandboxApp = lazy(() => import('./apps/SandboxApp'));

export default function Win7Desktop({
	manifest,
	initialTarget,
	ready,
}: {
	manifest: LabworkManifest;
	initialTarget: DesktopTarget | null;
	ready: () => void;
}) {
	const [preferences, setPreferences] = useState(readPreferences);
	const [scan, setScan] = useState(true);
	const [recents, setRecents] = useState(() => readRecentLabs(manifest));
	const recordRecent = useCallback((target: RecentLab) => setRecents((past) => addRecentLab(past, target)), []);
	useEffect(() => writeRecentLabs(recents), [recents]);
	const [sounds] = useState(createSounds);
	const [muted, setMuted] = useState(storedMute);
	const [wallpaper, setWallpaper] = useState<'harmony' | 'bliss'>(() => {
		try {
			return localStorage.getItem('labos-wallpaper') === 'bliss' ? 'bliss' : 'harmony';
		} catch {
			return 'harmony';
		}
	});
	const [note, setNote] = useState(() => {
		try {
			return sessionStorage.getItem('labos-note-closed') !== 'true';
		} catch {
			return true;
		}
	});
	const [boot, setBoot] = useState(() => !initialTarget && document.documentElement.dataset.labos === 'boot');
	const [sceneSettled, setSceneSettled] = useState(false);
	const [sceneStarted, setSceneStarted] = useState(false);
	const beginScene = useCallback(() => setSceneStarted(true), []);
	const finishBoot = useCallback(() => {
		const hadFocus = document.activeElement?.closest('.labos-boot, #labos-preboot');
		rememberBoot();
		document.documentElement.dataset.labos = 'ready';
		setBoot(false);
		if (hadFocus)
			requestAnimationFrame(() =>
				document.querySelector<HTMLElement>('.room-seat, .aero-surface:not([hidden])')?.focus()
			);
	}, []);
	const [focus, setFocus] = useState(false);
	const [snapPreview, setSnapPreview] = useState(false);
	const [menu, setMenu] = useState<(MenuPoint & { fileId?: string }) | null>(null);
	const marquee = useMarquee();
	const [userFiles, setUserFiles] = useState(() => loadUserFiles());
	const fileStore = useRef(userFiles);
	const [editor, setEditor] = useState<{ id: string | null; revision: number }>({ id: null, revision: 0 });
	const [screensaver, setScreensaver] = useState(false);
	const [balloon, setBalloon] = useState(false);
	const balloonSeen = useRef(false);
	const balloonTimer = useRef(0);
	const desktopBatch = useRef<App[]>([]);
	const [refreshing, setRefreshing] = useState(false);
	const refreshTimer = useRef(0);
	const workspace = useRef<HTMLDivElement>(null);
	const menuFocus = useRef<HTMLElement | null>(null);
	useEffect(() => () => window.clearTimeout(refreshTimer.current), []);
	const dismissMenu = useCallback((restore: boolean) => {
		setMenu(null);
		if (restore) (menuFocus.current ?? workspace.current)?.focus({ preventScroll: true });
	}, []);
	function openMenu(event: MouseEvent<HTMLDivElement>) {
		const fileIcon = (event.target as Element).closest<HTMLElement>('[data-user-file]');
		const fileId = fileIcon?.dataset.userFile;
		if (!fileId && event.target !== event.currentTarget) return;
		const anchor =
			event.clientX || event.clientY
				? workspacePoint(event.currentTarget, event.clientX, event.clientY)
				: { x: 8, y: 8 };
		if (!anchor) return;
		event.preventDefault();
		menuFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		setMenu({ ...anchor, fileId });
	}
	function refreshIcons() {
		dismissMenu(true);
		setRefreshing(true);
		window.clearTimeout(refreshTimer.current);
		refreshTimer.current = window.setTimeout(() => setRefreshing(false), 220);
		sounds.play('notify');
	}
	const [roomPhase, setRoomPhase] = useState<
		'room' | 'entering' | 'desktop' | 'leaving' | 'returning' | 'linked' | 'revealing'
	>(initialTarget ? 'linked' : 'room');
	const [holdRoom, setHoldRoom] = useState(Boolean(initialTarget));
	const [roomAvailable, setRoomAvailable] = useState(false);
	const [resetRevision, setResetRevision] = useState(0);
	const initialReveal = useRef(Boolean(initialTarget));
	const [selection, setSelection] = useState<DesktopTarget | null>(initialTarget);
	const enter = useCallback(() => setRoomPhase((phase) => (phase === 'room' ? 'entering' : phase)), []);
	const cameraArrived = useCallback((atSeat: boolean) => {
		setRoomPhase((phase) => {
			if (atSeat && phase === 'entering') return 'desktop';
			if (!atSeat && phase === 'returning') return 'room';
			return phase;
		});
	}, []);
	useEffect(() => {
		if (roomPhase !== 'leaving' && roomPhase !== 'revealing') return;
		const timer = window.setTimeout(() => setRoomPhase(roomPhase === 'leaving' ? 'returning' : 'room'), 180);
		return () => clearTimeout(timer);
	}, [roomPhase]);
	const [windows, setWindows] = useState<WindowState[]>(() => {
		const id = initialTarget?.id ?? (matchMedia('(min-width: 641px)').matches ? 'explorer' : undefined);
		return id ? [{ id, x: initialTarget ? 20 : 29, y: 6, minimized: false, maximized: false }] : [];
	});
	const surface = useRef<HTMLDivElement>(null);
	const [roomOn, setRoomOn] = useState(false);
	const desktopVisible =
		!boot && sceneSettled && (roomOn ? roomPhase === 'desktop' : roomPhase === 'room' || roomPhase === 'linked');
	useEffect(() => {
		if (!desktopVisible || balloonSeen.current) return;
		balloonSeen.current = true;
		try {
			if (sessionStorage.getItem('labos-network-balloon') === '1') return;
			sessionStorage.setItem('labos-network-balloon', '1');
		} catch {
			/* Optional session storage. */
		}
		setBalloon(true);
		balloonTimer.current = window.setTimeout(() => setBalloon(false), 4500);
	}, [desktopVisible]);
	useEffect(() => () => window.clearTimeout(balloonTimer.current), []);
	const [rendererFailed, setRendererFailed] = useState(false);
	const [power, setPower] = useState<'on' | 'closing' | 'off' | 'booting'>('on');
	const powerTimer = useRef<number | undefined>(undefined);
	const powered = power === 'on' || power === 'booting';
	useEffect(() => () => clearTimeout(powerTimer.current), []);
	function settlePower(next: 'on' | 'off') {
		clearTimeout(powerTimer.current);
		setPower(next);
	}
	function togglePower() {
		if (power === 'closing' || power === 'booting') return;
		const starting = power === 'off';
		sounds.play(starting ? 'powerOn' : 'powerOff');
		setPower(starting ? 'booting' : 'closing');
		powerTimer.current = window.setTimeout(() => settlePower(starting ? 'on' : 'off'), starting ? 730 : 380);
	}
	const showRoom = useCallback(() => {
		setRoomOn(true);
		setSceneSettled(true);
		if (initialReveal.current) {
			initialReveal.current = false;
			setRoomPhase('revealing');
		}
	}, []);
	const hideRoom = useCallback(() => {
		setSceneSettled(true);
		setRoomOn(false);
		setRoomPhase((phase) => (phase === 'linked' ? 'linked' : 'room'));
		clearTimeout(powerTimer.current);
		setPower('on');
	}, []);
	const failRoom = useCallback(() => {
		setSceneSettled(true);
		setRoomOn(false);
		setRoomPhase((phase) => (phase === 'linked' ? 'linked' : 'room'));
		setRendererFailed(true);
		clearTimeout(powerTimer.current);
		setPower('on');
	}, []);
	const origin = useRef<HTMLElement | null>(null);
	const t: Translate = useCallback((zh, en) => (preferences.lang === 'en' ? en : zh), [preferences.lang]);
	const loadingWindow = <p role="status">{t('正在加载…', 'Loading…')}</p>;
	useEffect(() => {
		ready();
	}, [ready]);
	useEffect(() => {
		if (!boot) {
			document.documentElement.dataset.labos = 'ready';
			sounds.ready();
		}
	}, [boot, sounds]);
	useEffect(() => {
		function gesture(event: Event) {
			if (
				!(event.target instanceof Element) ||
				!event.target.closest('.retro-home, #labos-preboot') ||
				event.target.closest('[data-sound-toggle]')
			)
				return;
			const blank = event instanceof PointerEvent && event.button === 0 && event.target.matches('.aero-workspace');
			sounds.unlock(blank);
		}
		document.addEventListener('pointerdown', gesture, true);
		document.addEventListener('keydown', gesture, true);
		return () => {
			document.removeEventListener('pointerdown', gesture, true);
			document.removeEventListener('keydown', gesture, true);
			sounds.dispose();
		};
	}, [sounds]);
	useEffect(() => {
		const observer = new MutationObserver(() => setPreferences(readPreferences()));
		observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'class'] });
		return () => observer.disconnect();
	}, []);
	const requestFocus = useCallback(() => {
		if (focus) return;
		origin.current = document.activeElement as HTMLElement | null;
		setFocus(true);
	}, [focus]);
	const escape = useCallback(() => {
		setFocus(false);
		requestAnimationFrame(() => origin.current?.focus());
	}, []);
	const canReturn = roomPhase === 'desktop' || (roomPhase === 'linked' && roomAvailable && holdRoom && !rendererFailed);
	const returnToRoom = useCallback(() => {
		if (!canReturn) return;
		setMenu(null);
		setBalloon(false);
		if (roomPhase === 'linked') setHoldRoom(false);
		else setRoomPhase('leaving');
	}, [canReturn, roomPhase]);
	const onReaderEscape = useCallback(() => {
		if (focus) escape();
		else returnToRoom();
	}, [focus, escape, returnToRoom]);
	useEffect(() => {
		function exit(event: KeyboardEvent) {
			if (
				event.key !== 'Escape' ||
				event.defaultPrevented ||
				event.isComposing ||
				menu ||
				screensaver ||
				surface.current?.querySelector('[data-room-layer]:not([hidden])')
			)
				return;
			if (!focus && !canReturn && roomPhase !== 'entering') return;
			event.preventDefault();
			if (focus) escape();
			else if (roomPhase === 'entering') setRoomPhase('returning');
			else returnToRoom();
		}
		window.addEventListener('keydown', exit);
		return () => window.removeEventListener('keydown', exit);
	}, [focus, menu, screensaver, roomPhase, canReturn, escape, returnToRoom]);
	const previousRoomPhase = useRef(roomPhase);
	useEffect(() => {
		const previous = previousRoomPhase.current;
		previousRoomPhase.current = roomPhase;
		if (roomPhase === 'desktop') surface.current?.focus({ preventScroll: true });
		if (roomPhase === 'room' && (previous === 'returning' || previous === 'revealing'))
			document.querySelector<HTMLButtonElement>('.room-seat')?.focus({ preventScroll: true });
	}, [roomPhase]);
	useEffect(() => {
		if (!focus || !surface.current) return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		const hidden: HTMLElement[] = [];
		for (let node: HTMLElement | null = surface.current; node && node !== document.body; node = node.parentElement) {
			for (const sibling of node.parentElement?.children ?? []) {
				if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
					sibling.inert = true;
					hidden.push(sibling);
				}
			}
		}
		surface.current.querySelector<HTMLButtonElement>('.aero-return')?.focus();
		return () => {
			document.body.style.overflow = previous;
			hidden.forEach((node) => {
				node.inert = false;
			});
		};
	}, [focus]);
	function launch(id: App) {
		sounds.play('windowOpen');
		setWindows((items) => {
			const existing = items.find((item) => item.id === id);
			return [
				...items.filter((item) => item.id !== id),
				existing
					? { ...existing, minimized: false }
					: { id, x: 14 + (items.length % 5) * 3, y: 5 + (items.length % 5) * 2, minimized: false, maximized: false },
			];
		});
		requestAnimationFrame(() =>
			surface.current?.querySelector<HTMLButtonElement>(`[data-app="${id}"] .aero-controls button`)?.focus()
		);
	}
	function update(id: App, changes: Partial<WindowState>) {
		if (changes.minimized) sounds.play('windowClose');
		setWindows((items) => items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
		if (changes.minimized)
			requestAnimationFrame(() => surface.current?.querySelector<HTMLButtonElement>(`[data-task="${id}"]`)?.focus());
	}
	const active = windows.findLast((win) => !win.minimized)?.id;
	const desktopShown = active === undefined && windows.some((win) => desktopBatch.current.includes(win.id));
	function showDesktop() {
		const visible = windows.filter((item) => !item.minimized);
		if (visible.length) {
			desktopBatch.current = visible.map((item) => item.id);
			setWindows((items) => items.map((item) => (item.minimized ? item : { ...item, minimized: true })));
			sounds.play('windowClose');
		} else if (desktopShown) {
			const restore = desktopBatch.current;
			desktopBatch.current = [];
			setWindows((items) => items.map((item) => (restore.includes(item.id) ? { ...item, minimized: false } : item)));
			sounds.play('windowOpen');
		}
	}
	function persistFiles(next: UserFile[]) {
		fileStore.current = next;
		setUserFiles(next);
		persistUserFiles(next);
	}
	function saveFile(id: string | null, title: string, body: string) {
		const saved = saveUserFile(fileStore.current, id, title, body);
		if (!saved) return null;
		persistFiles(saved.files);
		setEditor((current) => ({ ...current, id: saved.file.id }));
		sounds.play('notify');
		return saved.file;
	}
	function removeFile(id: string) {
		persistFiles(deleteUserFile(fileStore.current, id));
		if (id === editor.id) close('editor');
		else sounds.play('notify');
	}
	function openEditor(id: string | null) {
		setEditor((current) =>
			id === current.id && windows.some((win) => win.id === 'editor') ? current : { id, revision: current.revision + 1 }
		);
		launch('editor');
	}
	function wakeScreensaver() {
		setScreensaver(false);
		requestAnimationFrame(() => surface.current?.querySelector<HTMLButtonElement>('.aero-start')?.focus());
	}
	function activate(id: App) {
		setWindows((items) => {
			const item = items.find((win) => win.id === id);
			return !item || items.at(-1) === item ? items : [...items.filter((win) => win.id !== id), item];
		});
	}
	function close(id: App) {
		desktopBatch.current = desktopBatch.current.filter((item) => item !== id);
		if (id === 'editor') setEditor((current) => ({ id: null, revision: current.revision + 1 }));
		sounds.play('windowClose');
		setSelection((target) => (target?.id === id ? null : target));
		setWindows((items) => items.filter((item) => item.id !== id));
		requestAnimationFrame(() =>
			surface.current
				?.querySelector<HTMLButtonElement>(
					apps.some((app) => app === id) || id === 'recycle' ? `[data-launch="${id}"]` : '.aero-start'
				)
				?.focus()
		);
	}
	function openTarget(target: DesktopTarget) {
		if ((target.id === 'explorer' || target.id === 'reader') && target.slug)
			recordRecent({ id: target.id, slug: target.slug });
		if (target.id === 'labs' && target.tab) recordRecent({ id: 'labs', tab: target.tab });
		if (target.id === 'editor') return openEditor(null);
		setSelection(target);
		launch(target.id);
	}
	function openTrafficPage(path: string) {
		const project = manifest.projects.find((item) => item.url === path);
		const article = manifest.articles.find((item) => item.url === path);
		if (project) {
			openTarget({ id: 'explorer', slug: project.slug });
		} else if (article) {
			openTarget({ id: 'reader', slug: article.slug });
		}
	}
	function theme() {
		document.querySelector<HTMLElement>('theme-toggle button')?.click();
	}
	function language() {
		document.querySelector<HTMLElement>('lang-switcher button')?.click();
	}

	function toggleMute() {
		const next = !muted;
		setMuted(next);
		sounds.setMuted(next);
		if (!next) sounds.unlock(false);
	}
	function switchWallpaper() {
		const next = wallpaper === 'harmony' ? 'bliss' : 'harmony';
		setWallpaper(next);
		try {
			localStorage.setItem('labos-wallpaper', next);
		} catch {
			/* optional persistence */
		}
		sounds.play('notify');
	}
	function closeNote() {
		setNote(false);
		try {
			sessionStorage.setItem('labos-note-closed', 'true');
		} catch {
			/* optional persistence */
		}
		sounds.play('notify');
		requestAnimationFrame(() => surface.current?.querySelector<HTMLButtonElement>('[data-launch=explorer]')?.focus());
	}
	const deleted = userFiles.filter((file) => file.deletedAt !== null);
	const activeFiles = userFiles.filter((file) => file.deletedAt === null);
	const editorFile = activeFiles.find((file) => file.id === editor.id) ?? null;
	return (
		<main className="retro-home" data-view={focus ? 'focus' : 'desk'}>
			{boot && <BootSplash t={t} ready={sceneSettled} begin={beginScene} finish={finishBoot} />}
			{screensaver && (
				<Suspense
					fallback={
						<button type="button" className="aero-screensaver-loading" onClick={wakeScreensaver}>
							{t('正在启动屏保。点击取消。', 'Starting screensaver. Click to cancel.')}
						</button>
					}
				>
					<Screensaver lang={preferences.lang} onWake={wakeScreensaver} />
				</Suspense>
			)}
			<div className="retro-shell" inert={boot || screensaver}>
				<header className="retro-heading">
					<div>
						<small>HUAT / COMPUTER SCIENCE / ARCHIVE</small>
						<h1>{t('课程实验档案', 'Labwork Archive')}</h1>
					</div>
					<button type="button" onClick={requestFocus}>
						{t('聚焦屏幕', 'Focus screen')} ↗
					</button>
				</header>
				<div className="crt-stage" data-room={roomOn} data-room-phase={roomPhase} data-power-state={power}>
					{!rendererFailed && (!boot || sceneStarted) && (
						<CrtSceneIsland
							manifest={manifest}
							lang={preferences.lang}
							wallpaper={wallpaper}
							scan={scan}
							seated={roomPhase === 'entering' || roomPhase === 'desktop' || roomPhase === 'leaving'}
							sit={powered ? enter : noop}
							arrived={cameraArrived}
							resetRevision={resetRevision}
							interactive={roomPhase === 'room'}
							dark={preferences.dark}
							powered={powered}
							togglePower={togglePower}
							ready={showRoom}
							fail={failRoom}
							onDisable={hideRoom}
							defer={holdRoom}
							onEligibility={setRoomAvailable}
						/>
					)}
					{roomOn && !focus && (
						<RoomHud
							t={t}
							busy={roomPhase !== 'room'}
							enter={enter}
							resetView={() => setResetRevision((revision) => revision + 1)}
							dark={preferences.dark}
							changeTheme={theme}
							muted={muted}
							changeMute={toggleMute}
							powered={powered}
							changePower={togglePower}
						/>
					)}
					<div
						ref={surface}
						className="aero-surface"
						hidden={roomOn && roomPhase !== 'desktop' && roomPhase !== 'leaving' && roomPhase !== 'revealing' && !focus}
						inert={roomPhase === 'leaving' || roomPhase === 'revealing'}
						data-immersive={roomOn && (roomPhase === 'desktop' || roomPhase === 'leaving' || roomPhase === 'revealing')}
						tabIndex={-1}
						data-wallpaper={wallpaper}
						data-focused={focus}
						data-scan={scan && !focus}
						data-dark={preferences.dark}
						role={focus ? 'dialog' : undefined}
						aria-modal={focus || undefined}
						aria-label={focus ? t('聚焦阅读', 'Focused archive') : undefined}
					>
						{focus && (
							<button className="aero-return" type="button" onClick={escape}>
								{t('退回机房', 'Back to room')} · Esc
							</button>
						)}
						<div className="crt-desktop-content">
							<div
								className="aero-workspace"
								ref={workspace}
								tabIndex={0}
								aria-label={t('桌面工作区', 'Desktop workspace')}
								onContextMenu={openMenu}
								{...marquee.handlers}
								onKeyDown={(event) => {
									const target = event.target as HTMLElement;
									const fileId = target.dataset.userFile;
									if (
										(!fileId && target !== event.currentTarget) ||
										!(event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))
									)
										return;
									event.preventDefault();
									menuFocus.current = target;
									const rect = target.getBoundingClientRect();
									const anchor = fileId ? workspacePoint(event.currentTarget, rect.left, rect.bottom) : { x: 8, y: 8 };
									if (anchor) setMenu({ ...anchor, fileId });
								}}
								onClickCapture={(event) => {
									const target = event.target as Element;
									if (target.closest('a, h3 button, .aero-reader-tools button')) sounds.play('click');
								}}
							>
								{note && (
									<aside className="aero-sticky" aria-label={t('机房便签', 'Lab sticky note')}>
										<button type="button" onClick={closeNote} aria-label={t('关闭便签', 'Close sticky note')}>
											×
										</button>
										<strong>{t('机房使用提示', 'Lab notes')}</strong>
										<p>
											{t(
												'打开「计算机」找课程；长文可聚焦阅读，按 Esc 返回。',
												'Find courses in Computer. Focus on long reads, then press Esc to return.'
											)}
										</p>
									</aside>
								)}
								<div className="aero-icons" data-refreshing={refreshing}>
									{apps.map((id) => (
										<button
											type="button"
											key={id}
											data-launch={id}
											data-desktop-icon={id}
											data-selected={marquee.selected.has(id)}
											onClick={() => launch(id)}
										>
											<Icon name={id} />
											{t(...labels[id])}
										</button>
									))}
									<a
										href={manifest.engineeringLab}
										data-desktop-icon="workstation"
										data-selected={marquee.selected.has('workstation')}
										target="_blank"
										rel="noopener noreferrer"
										title={t(
											'前往现代工程工作站（在新标签页打开）',
											'Open the modern engineering workstation in a new tab'
										)}
									>
										<Icon name="workstation" />
										Kerwin Lab OS.exe
									</a>
									<a
										href={manifest.homepage}
										data-desktop-icon="home"
										data-selected={marquee.selected.has('home')}
										target="_blank"
										rel="noopener noreferrer"
										title={t('个人主页', 'Personal homepage')}
									>
										<Icon name="home" />
										{t('个人主页', 'Homepage')}
									</a>
									<a
										href={manifest.source}
										target="_blank"
										rel="noopener noreferrer"
										data-desktop-icon="source"
										data-selected={marquee.selected.has('source')}
									>
										<Icon name="github" />
										GitHub
									</a>
									<button
										type="button"
										data-launch="recycle"
										data-desktop-icon="recycle"
										data-full={deleted.length > 0}
										data-selected={marquee.selected.has('recycle')}
										onClick={() => launch('recycle')}
									>
										<Icon name={deleted.length ? 'recycle-full' : 'recycle'} />
										{t(...labels.recycle)}
									</button>
								</div>
								{activeFiles.length > 0 && (
									<div className="aero-doc-icons" aria-label={t('我的文本文档', 'My text documents')}>
										{activeFiles.map((file) => (
											<button
												type="button"
												key={file.id}
												data-desktop-icon={`file:${file.id}`}
												data-user-file={file.id}
												data-selected={marquee.selected.has(`file:${file.id}`)}
												title={file.title}
												onClick={() => openEditor(file.id)}
											>
												<Icon name="document" /> <small>{file.title}</small>
											</button>
										))}
									</div>
								)}
								{marquee.box && (
									<div
										className="aero-marquee"
										style={{
											left: marquee.box.x,
											top: marquee.box.y,
											width: marquee.box.width,
											height: marquee.box.height,
										}}
										aria-hidden="true"
									/>
								)}
								{windows.map((win, index) => (
									<WindowManager
										key={win.id}
										window={win}
										order={index + 2}
										t={t}
										activate={() => activate(win.id)}
										update={(changes) => update(win.id, changes)}
										close={() => close(win.id)}
										onSnap={() => sounds.play('windowOpen')}
										onSnapPreview={setSnapPreview}
									>
										{win.id === 'explorer' && (
											<ExplorerApp
												recordRecent={recordRecent}
												selection={selection?.id === 'explorer' && selection.slug ? selection : null}
												manifest={manifest}
												lang={preferences.lang}
												t={t}
												focus={requestFocus}
												escape={onReaderEscape}
											/>
										)}
										{win.id === 'reader' && (
											<ReaderApp
												recordRecent={recordRecent}
												selection={selection?.id === 'reader' && selection.slug ? selection : null}
												manifest={manifest}
												lang={preferences.lang}
												t={t}
												focus={requestFocus}
												escape={onReaderEscape}
											/>
										)}
										{win.id === 'about' && (
											<Suspense fallback={loadingWindow}>
												<NotepadApp url={manifest.about} t={t} escape={onReaderEscape} />
											</Suspense>
										)}
										{win.id === 'labs' && (
											<Suspense fallback={loadingWindow}>
												<SandboxApp
													recordRecent={recordRecent}
													selection={selection?.id === 'labs' ? selection : null}
													t={t}
													focus={requestFocus}
													escape={onReaderEscape}
													visible={power === 'on' && !win.minimized}
													ArchiveFrame={ArchiveFrame}
												/>
											</Suspense>
										)}
										{win.id === 'system' && (
											<Suspense fallback={loadingWindow}>
												<SystemInfoApp manifest={manifest} t={t} />
											</Suspense>
										)}
										{win.id === 'games' && (
											<Suspense fallback={loadingWindow}>
												<GamesApp selection={selection?.id === 'games' ? selection : null} t={t} play={sounds.play} />
											</Suspense>
										)}
										{win.id === 'cmd' && (
											<Suspense fallback={loadingWindow}>
												<CmdApp
													manifest={manifest}
													t={t}
													play={sounds.play}
													openTarget={openTarget}
													close={() => close('cmd')}
												/>
											</Suspense>
										)}
										{win.id === 'paint' && (
											<Suspense fallback={loadingWindow}>
												<PaintApp t={t} play={sounds.play} />
											</Suspense>
										)}
										{win.id === 'editor' && (
											<Suspense fallback={loadingWindow}>
												<EditorApp
													key={editor.revision}
													lang={preferences.lang}
													file={editorFile}
													onSave={saveFile}
													onDelete={removeFile}
												/>
											</Suspense>
										)}
										{win.id === 'calc' && (
											<Suspense fallback={loadingWindow}>
												<CalculatorApp lang={preferences.lang} play={sounds.play} />
											</Suspense>
										)}
										{win.id === 'recycle' && (
											<Suspense fallback={loadingWindow}>
												<RecycleBinApp
													lang={preferences.lang}
													files={deleted}
													onRestore={(id) => {
														persistFiles(restoreUserFile(fileStore.current, id));
														sounds.play('notify');
													}}
													onEmpty={() => {
														persistFiles(emptyRecycleBin(fileStore.current));
														sounds.play('notify');
													}}
												/>
											</Suspense>
										)}
										{win.id === 'traffic' && (
											<Suspense fallback={loadingWindow}>
												<TrafficApp manifest={manifest} t={t} openPage={openTrafficPage} />
											</Suspense>
										)}
									</WindowManager>
								))}
								{snapPreview && <div className="aero-snap-preview" aria-hidden="true" />}
								{menu && (
									<DesktopContextMenu
										t={t}
										anchor={menu}
										dismiss={dismissMenu}
										refresh={refreshIcons}
										newFile={() => {
											dismissMenu(false);
											openEditor(null);
										}}
										removeFile={
											menu.fileId
												? () => {
														dismissMenu(false);
														removeFile(menu.fileId!);
														workspace.current?.focus();
													}
												: undefined
										}
										wallpaper={() => {
											dismissMenu(true);
											switchWallpaper();
										}}
										properties={() => {
											dismissMenu(false);
											launch('system');
										}}
									/>
								)}
							</div>
							<Taskbar
								recents={recents}
								manifest={manifest}
								openTarget={openTarget}
								t={t}
								lang={preferences.lang}
								showDesktop={showDesktop}
								desktopShown={desktopShown}
								balloon={balloon}
								closeBalloon={() => setBalloon(false)}
								startScreensaver={() => {
									setBalloon(false);
									setScreensaver(true);
								}}
								windows={windows}
								active={active}
								launch={launch}
								task={(id) => (id === active ? update(id, { minimized: true }) : launch(id))}
								dark={preferences.dark}
								theme={theme}
								language={language}
								scan={scan}
								scanlines={() => setScan(!scan)}
								focus={focus}
								toggleFocus={focus ? escape : requestFocus}
								muted={muted}
								toggleMute={toggleMute}
								wallpaper={switchWallpaper}
								onReturnRoom={canReturn && !focus ? returnToRoom : undefined}
							/>
						</div>
					</div>
				</div>
			</div>
		</main>
	);
}
