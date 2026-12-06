import { useEffect, useId, useRef, useState, type SubmitEvent, type KeyboardEvent } from 'react';
import type { LabworkManifest } from '../../../lib/labwork-manifest';
import { getStatsSnapshot, refreshStats } from '../../../lib/stats-client';
import type { DesktopTarget } from '../desktop-target';
import type { Translate } from '../model';
import type { Sound } from '../sound';
import {
	cmdCompletion,
	cmdInputLimit,
	cmdLineLimit,
	cmdPrompt,
	cmdStats,
	cmdWorkstationLink,
	runCmd,
	type CmdContext,
} from './cmd-commands';
import { domains } from './explorer-model';
import styles from './cmd.css?inline';

type Props = {
	manifest: LabworkManifest;
	t: Translate;
	play: (sound: Exclude<Sound, 'startup'>) => void;
	openTarget: (target: DesktopTarget) => void;
	close: () => void;
};

type Output = { id: number; text: string; href?: string };
const historyLimit = 60;

export default function CmdApp({ manifest, t, play, openTarget, close }: Props) {
	const [input, setInput] = useState('');
	const [directory, setDirectory] = useState<string | null>(null);
	const [lines, setLines] = useState<Output[]>([]);
	const [showBoot, setShowBoot] = useState(true);
	const hintId = useId();
	const field = useRef<HTMLInputElement>(null);
	const output = useRef<HTMLDivElement>(null);
	const composing = useRef(false);
	const sequence = useRef(0);
	const pending = useRef<number[]>([]);
	const generation = useRef(0);
	const history = useRef<string[]>([]);
	const position = useRef<number | null>(null);
	const draft = useRef('');
	const completionShown = useRef('');
	const context: CmdContext = { t, domains, projects: manifest.projects, articles: manifest.articles };
	const prompt = cmdPrompt(directory, context);

	useEffect(() => {
		field.current?.focus({ preventScroll: true });
		return () => {
			pending.current.forEach((job) => window.clearTimeout(job));
			generation.current += 1;
		};
	}, []);

	useEffect(() => {
		if (output.current) output.current.scrollTop = output.current.scrollHeight;
	}, [lines]);

	function append(items: Array<string | { text: string; href: string }>) {
		if (!items.length) return;
		const next = items.map((item) =>
			typeof item === 'string' ? { id: sequence.current++, text: item } : { id: sequence.current++, ...item }
		);
		setLines((previous) => [...previous, ...next].slice(-cmdLineLimit));
	}

	function stopPing() {
		pending.current.forEach((job) => window.clearTimeout(job));
		pending.current = [];
	}

	function runPing() {
		stopPing();
		append([
			t('正在模拟 ping kerwin-lab-os（不发送网络请求）…', 'Simulating ping kerwin-lab-os (no network requests)…'),
		]);
		const durations = [15, 12, 16, 13];
		const href = cmdWorkstationLink(manifest.workstation);
		durations.forEach((duration, i) => {
			const job = window.setTimeout(
				() => {
					pending.current = pending.current.filter((item) => item !== job);
					append([
						t(
							`模拟回复 ${i + 1}/4：来自 kerwin-lab-os：字节=32 时间=${duration}ms TTL=64`,
							`Simulated reply ${i + 1}/4 from kerwin-lab-os: bytes=32 time=${duration}ms TTL=64`
						),
					]);
					if (i === durations.length - 1) {
						append([
							t(
								'模拟统计：已发送 4，已接收 4。未执行真实连通性检测。',
								'Simulation: 4 sent, 4 received. Connectivity was not tested.'
							),
							...(href
								? [{ text: t('打开现代 Ubuntu 工作站 ↗', 'Open the modern Ubuntu workstation ↗') + ` ${href}`, href }]
								: [t('现代工作站链接不可用。', 'The modern workstation link is unavailable.')]),
						]);
					}
				},
				240 * (i + 1)
			);
			pending.current.push(job);
		});
	}

	function submit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		if (composing.current || !input.trim()) return;
		const command = input.trim();
		if (history.current.at(-1) !== command) history.current.push(command);
		if (history.current.length > historyLimit) history.current.shift();
		position.current = null;
		draft.current = '';
		completionShown.current = '';
		setInput('');
		const action = runCmd(command, directory, context);
		play('click');
		if (action.kind === 'clear') {
			stopPing();
			generation.current += 1;
			setLines([]);
			setShowBoot(false);
			return;
		}
		if (action.kind === 'close') {
			close();
			return;
		}
		append([prompt + command]);
		switch (action.kind) {
			case 'text':
				append(action.lines);
				break;
			case 'cd':
				setDirectory(action.directory);
				break;
			case 'open':
				append([t('正在打开…', 'Opening…')]);
				openTarget(action.target);
				break;
			case 'stats': {
				const request = generation.current;
				append([t('正在查询流量统计…', 'Reading traffic statistics…')]);
				const finish = () => {
					if (generation.current === request) append(cmdStats(getStatsSnapshot(), context));
				};
				void refreshStats().then(finish, finish);
				break;
			}
			case 'ping':
				runPing();
				break;
		}
		field.current?.focus({ preventScroll: true });
	}

	function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.nativeEvent.isComposing || composing.current) return;
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
			if (!history.current.length) return;
			if (event.key === 'ArrowDown' && position.current === null) return;
			event.preventDefault();
			if (position.current === null) draft.current = input;
			const current = position.current ?? history.current.length;
			const next = Math.max(0, current + (event.key === 'ArrowUp' ? -1 : 1));
			position.current = next < history.current.length ? next : null;
			setInput(position.current === null ? draft.current : history.current[position.current]);
			completionShown.current = '';
			requestAnimationFrame(() => {
				const control = field.current;
				control?.setSelectionRange(control.value.length, control.value.length);
			});
		} else if (event.key === 'Tab' && !event.shiftKey && input.trim()) {
			const next = cmdCompletion(input, context);
			if (!next || (next.value === input && (next.matches.length === 1 || completionShown.current === input))) {
				return;
			}
			event.preventDefault();
			setInput(next.value);
			if (next.matches.length > 1 && next.value === input) {
				append([next.matches.slice(0, 12).join('  ') + (next.matches.length > 12 ? '  …' : '')]);
				completionShown.current = input;
			}
		}
	}

	return (
		<section className="aero-cmd" aria-label={t('命令提示符', 'Command Prompt')}>
			<style>{styles}</style>
			<div className="aero-cmd-output" ref={output} role="log" aria-label={t('控制台输出', 'Console output')}>
				{showBoot && (
					<div className="aero-cmd-boot">
						{t('HUAT LabOS [版本 6.1.7601] · HUAT-PC042', 'HUAT LabOS [Version 6.1.7601] · HUAT-PC042')}
					</div>
				)}
				{lines.map(({ id, text, href }) => (
					<div className="aero-cmd-line" key={id}>
						{href ? (
							<a href={href} target="_blank" rel="noopener noreferrer">
								{text}
							</a>
						) : (
							text
						)}
					</div>
				))}
			</div>
			<form className="aero-cmd-form" onSubmit={submit}>
				<span className="aero-cmd-prompt" aria-hidden="true">
					{prompt}
				</span>
				<input
					ref={field}
					className="aero-cmd-input"
					type="text"
					aria-label={t('输入命令', 'Enter command')}
					aria-describedby={hintId}
					autoCapitalize="none"
					autoComplete="off"
					spellCheck={false}
					enterKeyHint="go"
					maxLength={cmdInputLimit}
					value={input}
					onChange={(event) => {
						setInput(event.currentTarget.value);
						position.current = null;
						completionShown.current = '';
					}}
					onCompositionStart={() => {
						composing.current = true;
					}}
					onCompositionEnd={() => {
						composing.current = false;
					}}
					onKeyDown={onKeyDown}
				/>
			</form>
			<p className="aero-cmd-hint" id={hintId}>
				{t('输入 help 查看命令。↑ ↓ 历史，Tab 补全。', 'Type help. ↑ ↓ history, Tab completes.')}
			</p>
		</section>
	);
}
