import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Locale } from '../model';
import { userFileBodyLimit, userFileBytes, userFileTitleLimit, userFileExportName, type UserFile } from '../user-files';
import styles from './user-files.css?inline';

type Props = {
	lang: Locale;
	file: UserFile | null;
	onSave: (id: string | null, title: string, body: string) => UserFile | null;
	onDelete: (id: string) => void;
};

export default function EditorApp({ lang, file, onSave, onDelete }: Props) {
	const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
	const [id, setId] = useState(file?.id ?? null);
	const activeId = useRef(file?.id ?? null);
	const [title, setTitle] = useState(file?.title ?? '');
	const [body, setBody] = useState(file?.body ?? '');
	const [status, setStatus] = useState<'saved' | 'invalid' | 'download-error' | null>(null);
	const titleRef = useRef<HTMLInputElement>(null);
	const bodyRef = useRef<HTMLTextAreaElement>(null);
	const countId = useId();
	const bytes = useMemo(() => userFileBytes(body), [body]);
	const lines = body.split(/\r\n|\r|\n/).length;
	const words = useMemo(() => {
		if (typeof Intl.Segmenter === 'function') {
			let count = 0;
			for (const segment of new Intl.Segmenter(lang === 'zh' ? 'zh-CN' : 'en', { granularity: 'word' }).segment(body)) {
				if (segment.isWordLike) count++;
			}
			return count;
		}
		return body.trim().split(/\s+/u).filter(Boolean).length;
	}, [body, lang]);

	useEffect(() => {
		const next = file?.id ?? null;
		if (next === activeId.current) return;
		activeId.current = next;
		setId(next);
		setTitle(file?.title ?? '');
		setBody(file?.body ?? '');
		setStatus(null);
	}, [file]);

	useEffect(() => {
		(file ? bodyRef : titleRef).current?.focus({ preventScroll: true });
	}, []);

	function save() {
		if (!title.trim() || bytes > userFileBodyLimit) {
			setStatus('invalid');
			(!title.trim() ? titleRef : bodyRef).current?.focus();
			return;
		}
		const saved = onSave(id, title, body);
		if (!saved) {
			setStatus('invalid');
			return;
		}
		activeId.current = saved.id;
		setId(saved.id);
		setTitle(saved.title);
		setStatus('saved');
	}

	function download() {
		try {
			const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }));
			const anchor = document.createElement('a');
			anchor.href = url;
			anchor.download = userFileExportName(title || t('无标题', 'Untitled'));
			document.body.appendChild(anchor);
			try {
				anchor.click();
			} finally {
				anchor.remove();
				window.setTimeout(() => URL.revokeObjectURL(url), 1000);
			}
		} catch {
			setStatus('download-error');
		}
	}

	return (
		<section
			className="aero-user-files aero-editor"
			aria-label={t('记事本', 'Notepad')}
			onKeyDown={(event) => {
				if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's' && !event.nativeEvent.isComposing) {
					event.preventDefault();
					event.stopPropagation();
					save();
				}
			}}
		>
			<style>{styles}</style>
			<label className="aero-editor-title">
				{t('标题', 'Title')}
				<input
					ref={titleRef}
					value={title}
					maxLength={userFileTitleLimit}
					placeholder={t('无标题', 'Untitled')}
					onChange={(event) => {
						setTitle(event.currentTarget.value);
						setStatus(null);
					}}
				/>
			</label>
			<textarea
				ref={bodyRef}
				aria-label={t('正文', 'Content')}
				aria-describedby={countId}
				value={body}
				maxLength={userFileBodyLimit}
				onChange={(event) => {
					setBody(event.currentTarget.value);
					setStatus(null);
				}}
			/>
			<div className="aero-user-file-tools">
				<button type="button" onClick={save} aria-keyshortcuts="Control+S Meta+S">
					{t('保存', 'Save')}
				</button>
				<button type="button" onClick={download}>
					{t('导出 .txt', 'Export .txt')}
				</button>
				<button
					type="button"
					disabled={id === null}
					onClick={() => {
						if (id !== null) onDelete(id);
					}}
				>
					{t('移至回收站', 'Move to Recycle Bin')}
				</button>
			</div>
			<div className="aero-editor-count" id={countId} data-over-limit={bytes > userFileBodyLimit}>
				<span>{t(`${lines} 行 · ${words} 词`, `${lines} lines · ${words} words`)}</span>
				<span>{t(`${bytes}/${userFileBodyLimit} 字节`, `${bytes}/${userFileBodyLimit} bytes`)}</span>
			</div>
			{status && (
				<p role="status">
					{status === 'saved'
						? t('已保存到此桌面。', 'Saved to this desktop.')
						: status === 'download-error'
							? t('无法开始下载，正文仍保留在编辑框内。', 'Download could not start. Your text is still in the editor.')
							: t(
									'无法保存：请输入有效标题，正文不超过 20 KB，并确认桌面未达到 20 个文件上限。',
									'Unable to save. Enter a valid title, keep the text below 20 KB, and check the 20-file desktop limit.'
								)}
				</p>
			)}
		</section>
	);
}
