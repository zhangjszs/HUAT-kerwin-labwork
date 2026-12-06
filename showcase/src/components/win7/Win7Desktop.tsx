import { useCallback, useEffect, useRef, useState } from 'react';
import type { LabworkManifest } from '../../lib/labwork-manifest';
import { apps, labels, readPreferences, type App, type Translate } from './model';
import Taskbar from './Taskbar';
import Icon from './Icons';
import BootSplash from './BootSplash';
import { rememberBoot } from './boot-session';
import { createSounds, storedMute } from './sound';
import WindowManager, { type WindowState } from './WindowManager';
import ExplorerApp from './apps/ExplorerApp';
import ReaderApp from './apps/ReaderApp';
import SandboxApp from './apps/SandboxApp';
import NotepadApp from './apps/NotepadApp';
import CrtSceneIsland from '../crt/CrtSceneIsland';
import './win7-aero.css';

export default function Win7Desktop({ manifest, ready }: { manifest: LabworkManifest; ready: () => void }) {
	const [preferences, setPreferences] = useState(readPreferences);
	const [scan, setScan] = useState(true);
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
	const [boot, setBoot] = useState(() => document.documentElement.dataset.labos === 'boot');
	const [sceneSettled, setSceneSettled] = useState(false);
	const [sceneStarted, setSceneStarted] = useState(false);
	const beginScene = useCallback(() => setSceneStarted(true), []);
	const finishBoot = useCallback(() => {
		const hadFocus = document.activeElement?.closest('.labos-boot, #labos-preboot');
		rememberBoot();
		document.documentElement.dataset.labos = 'ready';
		setBoot(false);
		if (hadFocus) requestAnimationFrame(() => document.querySelector<HTMLElement>('.aero-surface')?.focus());
	}, []);
	const [focus, setFocus] = useState(false);
	const [closeUp, setCloseUp] = useState(false);
	const entering = useRef(false);
	const [windows, setWindows] = useState<WindowState[]>(() =>
		matchMedia('(min-width: 641px)').matches
			? [{ id: 'explorer', x: 29, y: 6, minimized: false, maximized: false }]
			: []
	);
	const stage = useRef<HTMLDivElement>(null);
	const surface = useRef<HTMLDivElement>(null);
	const powerButton = useRef<HTMLButtonElement>(null);
	const [projected, setProjected] = useState(false);
	const [rendererFailed, setRendererFailed] = useState(false);
	const [power, setPower] = useState<'on' | 'closing' | 'off' | 'booting'>('on');
	const powerTimer = useRef<number | undefined>(undefined);
	const powered = power === 'on' || power === 'booting';
	useEffect(() => () => clearTimeout(powerTimer.current), []);
	function settlePower(next: 'on' | 'off') {
		clearTimeout(powerTimer.current);
		setPower(next);
		powerButton.current?.focus();
	}
	function togglePower() {
		if (power === 'closing' || power === 'booting') return;
		const starting = power === 'off';
		sounds.play(starting ? 'powerOn' : 'powerOff');
		setPower(starting ? 'booting' : 'closing');
		powerTimer.current = window.setTimeout(() => settlePower(starting ? 'on' : 'off'), starting ? 730 : 380);
	}
	const showProjection = useCallback(() => {
		setProjected(true);
		setSceneSettled(true);
	}, []);
	const hideProjection = useCallback(() => {
		setSceneSettled(true);
		setProjected(false);
		clearTimeout(powerTimer.current);
		setPower('on');
	}, []);
	const failProjection = useCallback(() => {
		setSceneSettled(true);
		setProjected(false);
		setRendererFailed(true);
		clearTimeout(powerTimer.current);
		setPower('on');
	}, []);
	const origin = useRef<HTMLElement | null>(null);
	const t: Translate = (zh, en) => (preferences.lang === 'en' ? en : zh);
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
			sounds.unlock();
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
	const arrive = useCallback(() => {
		if (!entering.current) return;
		entering.current = false;
		setFocus(true);
	}, []);
	const requestFocus = useCallback(() => {
		if (focus || entering.current || power !== 'on') return;
		origin.current = document.activeElement as HTMLElement | null;
		entering.current = true;
		setCloseUp(true);
		if (!projected) arrive();
	}, [arrive, focus, power, projected]);
	const escape = useCallback(() => {
		entering.current = false;
		setCloseUp(false);
		setFocus(false);
		requestAnimationFrame(() => origin.current?.focus());
	}, []);
	useEffect(() => {
		if (!projected && closeUp) arrive();
	}, [projected, closeUp, arrive]);
	useEffect(() => {
		if (!closeUp && !focus) return;
		function exit(event: KeyboardEvent) {
			if (event.key === 'Escape' && !event.defaultPrevented) escape();
		}
		window.addEventListener('keydown', exit);
		return () => window.removeEventListener('keydown', exit);
	}, [focus, closeUp, escape]);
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
					: { id, x: 17 + items.length * 3, y: 6 + items.length * 4, minimized: false, maximized: false },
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
	function activate(id: App) {
		setWindows((items) => {
			const item = items.find((win) => win.id === id);
			return !item || items.at(-1) === item ? items : [...items.filter((win) => win.id !== id), item];
		});
	}
	function close(id: App) {
		sounds.play('windowClose');
		setWindows((items) => items.filter((item) => item.id !== id));
		requestAnimationFrame(() => surface.current?.querySelector<HTMLButtonElement>(`[data-launch="${id}"]`)?.focus());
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
		if (!next) sounds.unlock();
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
	return (
		<main className="retro-home" data-view={focus ? 'focus' : 'desk'}>
			{boot && <BootSplash t={t} ready={sceneSettled} begin={beginScene} finish={finishBoot} />}
			<div className="retro-shell" inert={boot}>
				<header className="retro-heading">
					<div>
						<small>HUAT / COMPUTER SCIENCE / ARCHIVE</small>
						<h1>{t('课程实验档案', 'Labwork Archive')}</h1>
					</div>
					<button type="button" onClick={requestFocus}>
						{t('聚焦屏幕', 'Focus screen')} ↗
					</button>
				</header>
				<div className="crt-stage" ref={stage} data-projected={projected}>
					{!rendererFailed && (!boot || sceneStarted) && (
						<CrtSceneIsland
							stage={stage}
							surface={surface}
							closeUp={closeUp}
							arrive={arrive}
							button={powerButton}
							dark={preferences.dark}
							powered={powered}
							ready={showProjection}
							fail={failProjection}
							onDisable={hideProjection}
						/>
					)}
					<button
						type="button"
						hidden={!projected || focus}
						ref={powerButton}
						className="crt-power"
						onClick={togglePower}
						aria-pressed={powered}
						aria-label={powered ? t('关闭 CRT 电源', 'Turn CRT off') : t('开启 CRT 电源', 'Turn CRT on')}
					>
						⏻
					</button>
					<div
						ref={surface}
						className="aero-surface"
						tabIndex={-1}
						data-wallpaper={wallpaper}
						data-focused={focus}
						data-scan={scan && !focus}
						data-dark={preferences.dark}
						data-powered={powered}
						data-power-state={power}
						role={focus ? 'dialog' : undefined}
						aria-modal={focus || undefined}
						aria-label={focus ? t('聚焦阅读', 'Focused archive') : undefined}
					>
						{focus && (
							<button className="aero-return" type="button" onClick={escape}>
								{t('退回机房', 'Back to room')} · Esc
							</button>
						)}
						{power === 'booting' && (
							<div className="crt-boot">
								<strong>HUAT LABWORK</strong>
								<button type="button" onClick={() => settlePower('on')}>
									{t('跳过', 'Skip')}
								</button>
							</div>
						)}
						<div className="crt-desktop-content" inert={power !== 'on'}>
							<div
								className="aero-workspace"
								onClickCapture={(event) => {
									const target = event.target as Element;
									if (target.closest('a, [data-launch], h3 button, .aero-reader-tools button')) sounds.play('click');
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
								<div className="aero-icons">
									{apps.map((id) => (
										<button type="button" key={id} data-launch={id} onClick={() => launch(id)}>
											<Icon name={id} />
											{t(...labels[id])}
										</button>
									))}
									<a href={manifest.homepage} target="_blank" rel="noopener noreferrer">
										<Icon name="home" />
										{t('个人主页', 'Homepage')}
									</a>
									<a href={manifest.source} target="_blank" rel="noopener noreferrer">
										<Icon name="github" />
										GitHub
									</a>
								</div>
								{windows.map((win, index) => (
									<WindowManager
										key={win.id}
										window={win}
										order={index + 2}
										t={t}
										activate={() => activate(win.id)}
										update={(changes) => update(win.id, changes)}
										close={() => close(win.id)}
									>
										{win.id === 'explorer' && (
											<ExplorerApp
												manifest={manifest}
												lang={preferences.lang}
												t={t}
												focus={requestFocus}
												escape={escape}
											/>
										)}
										{win.id === 'reader' && (
											<ReaderApp
												manifest={manifest}
												lang={preferences.lang}
												t={t}
												focus={requestFocus}
												escape={escape}
											/>
										)}
										{win.id === 'about' && <NotepadApp url={manifest.about} t={t} escape={escape} />}
										{win.id === 'labs' && <SandboxApp t={t} />}
									</WindowManager>
								))}
							</div>
							<Taskbar
								t={t}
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
							/>
						</div>
					</div>
				</div>
			</div>
		</main>
	);
}
