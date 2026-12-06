import { useCallback, useEffect, useRef, useState } from 'react';
import type { LabworkManifest } from '../../lib/labwork-manifest';
import { apps, icons, labels, readPreferences, type App, type Translate } from './model';
import Taskbar from './Taskbar';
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
	const [focus, setFocus] = useState(false);
	const [windows, setWindows] = useState<WindowState[]>([]);
	const surface = useRef<HTMLDivElement>(null);
	const powerButton = useRef<HTMLButtonElement>(null);
	const [projected, setProjected] = useState(false);
	const [rendererFailed, setRendererFailed] = useState(false);
	const [powered, setPowered] = useState(true);
	const showProjection = useCallback(() => setProjected(true), []);
	const hideProjection = useCallback(() => setProjected(false), []);
	const failProjection = useCallback(() => {
		setProjected(false);
		setRendererFailed(true);
		setPowered(true);
	}, []);
	const origin = useRef<HTMLElement | null>(null);
	const t: Translate = (zh, en) => (preferences.lang === 'en' ? en : zh);
	useEffect(() => {
		ready();
	}, [ready]);
	useEffect(() => {
		const observer = new MutationObserver(() => setPreferences(readPreferences()));
		observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'class'] });
		return () => observer.disconnect();
	}, []);
	const requestFocus = useCallback(() => {
		origin.current = document.activeElement as HTMLElement | null;
		setFocus(true);
		requestAnimationFrame(() => surface.current?.querySelector<HTMLButtonElement>('.aero-return')?.focus());
	}, []);
	const escape = useCallback(() => {
		setFocus(false);
		requestAnimationFrame(() => origin.current?.focus());
	}, []);
	useEffect(() => {
		if (!focus) return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		function exit(event: KeyboardEvent) {
			if (event.key === 'Escape' && !event.defaultPrevented) escape();
		}
		window.addEventListener('keydown', exit);
		return () => {
			document.body.style.overflow = previous;
			window.removeEventListener('keydown', exit);
		};
	}, [focus, escape]);
	function launch(id: App) {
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
		setWindows((items) => items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
	}
	const active = windows.findLast((win) => !win.minimized)?.id;
	function activate(id: App) {
		setWindows((items) => {
			const item = items.find((win) => win.id === id);
			return !item || items.at(-1) === item ? items : [...items.filter((win) => win.id !== id), item];
		});
	}
	function close(id: App) {
		setWindows((items) => items.filter((item) => item.id !== id));
		requestAnimationFrame(() => surface.current?.querySelector<HTMLButtonElement>(`[data-launch="${id}"]`)?.focus());
	}
	function theme() {
		document.querySelector<HTMLElement>('theme-toggle button')?.click();
	}
	function language() {
		document.querySelector<HTMLElement>('lang-switcher button')?.click();
	}

	return (
		<main className="retro-home" data-view={focus ? 'focus' : 'desk'}>
			<div className="retro-shell">
				<header className="retro-heading">
					<div>
						<small>HUAT / COMPUTER SCIENCE / ARCHIVE</small>
						<h1>{t('课程实验档案', 'Labwork Archive')}</h1>
					</div>
					<button type="button" onClick={requestFocus}>
						{t('聚焦屏幕', 'Focus screen')} ↗
					</button>
				</header>
				<div className="crt-stage" data-projected={projected}>
					{!rendererFailed && (
						<CrtSceneIsland
							surface={surface}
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
						onClick={() => setPowered((value) => !value)}
						aria-pressed={powered}
						aria-label={powered ? t('关闭 CRT 电源', 'Turn CRT off') : t('开启 CRT 电源', 'Turn CRT on')}
					>
						⏻
					</button>
					<div
						ref={surface}
						className="aero-surface"
						data-focused={focus}
						data-scan={scan && !focus}
						data-dark={preferences.dark}
						data-powered={powered}
					>
						{focus && (
							<button className="aero-return" type="button" onClick={escape}>
								{t('退回机房', 'Back to room')} · Esc
							</button>
						)}
						<div className="aero-workspace">
							<div className="aero-icons">
								{apps.map((id) => (
									<button type="button" key={id} data-launch={id} onClick={() => launch(id)}>
										<span aria-hidden="true">{icons[id]}</span>
										{t(...labels[id])}
									</button>
								))}
								<a href={manifest.homepage} target="_blank" rel="noopener noreferrer">
									<span aria-hidden="true">↗</span>
									{t('个人主页', 'Homepage')}
								</a>
								<a href={manifest.source} target="_blank" rel="noopener noreferrer">
									<span aria-hidden="true">⌘</span>GitHub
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
									{win.id === 'explorer' && <ExplorerApp manifest={manifest} lang={preferences.lang} t={t} />}
									{win.id === 'reader' && (
										<ReaderApp manifest={manifest} lang={preferences.lang} t={t} focus={requestFocus} escape={escape} />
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
						/>
					</div>
				</div>
			</div>
		</main>
	);
}
