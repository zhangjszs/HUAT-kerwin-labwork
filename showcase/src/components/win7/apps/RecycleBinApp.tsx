import { useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '../model';
import type { UserFile } from '../user-files';
import styles from './user-files.css?inline';

type Props = {
	lang: Locale;
	files: UserFile[];
	onRestore: (id: string) => void;
	onEmpty: () => void;
};

export default function RecycleBinApp({ lang, files, onRestore, onEmpty }: Props) {
	const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
	const [confirm, setConfirm] = useState(false);
	const [restoreEmptyFocus, setRestoreEmptyFocus] = useState(false);
	const headingId = useId();
	const warningId = useId();
	const cancelButton = useRef<HTMLButtonElement>(null);
	const emptyButton = useRef<HTMLButtonElement>(null);
	const status = useRef<HTMLParagraphElement>(null);
	const entries = files
		.filter((file): file is UserFile & { deletedAt: number } => file.deletedAt !== null)
		.sort((a, b) => b.deletedAt - a.deletedAt);
	const formatter = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en', {
		dateStyle: 'medium',
		timeStyle: 'short',
	});

	useEffect(() => {
		if (confirm) cancelButton.current?.focus();
		else if (restoreEmptyFocus) {
			emptyButton.current?.focus();
			setRestoreEmptyFocus(false);
		}
	}, [confirm, restoreEmptyFocus]);

	function dismiss() {
		setRestoreEmptyFocus(true);
		setConfirm(false);
	}

	return (
		<section className="aero-user-files aero-recycle-bin" aria-labelledby={headingId}>
			<style>{styles}</style>
			<header className="aero-user-file-tools">
				<h3 id={headingId}>{t('回收站', 'Recycle Bin')}</h3>
				<button ref={emptyButton} type="button" disabled={!entries.length || confirm} onClick={() => setConfirm(true)}>
					{t('清空回收站', 'Empty Recycle Bin')}
				</button>
			</header>
			{confirm && entries.length > 0 && (
				<div
					className="aero-recycle-confirm"
					role="group"
					aria-labelledby={warningId}
					onKeyDown={(event) => {
						if (event.key === 'Escape') {
							event.preventDefault();
							event.stopPropagation();
							dismiss();
						}
					}}
				>
					<p id={warningId}>
						{t(
							`永久删除回收站内的 ${entries.length} 个文件？此操作无法撤销。`,
							`Permanently delete all ${entries.length} files in the Recycle Bin? This cannot be undone.`
						)}
					</p>
					<div className="aero-user-file-tools">
						<button ref={cancelButton} type="button" onClick={dismiss}>
							{t('取消', 'Cancel')}
						</button>
						<button
							type="button"
							onClick={() => {
								onEmpty();
								setConfirm(false);
								status.current?.focus();
							}}
						>
							{t('永久删除', 'Delete permanently')}
						</button>
					</div>
				</div>
			)}
			<p ref={status} tabIndex={-1} className="aero-recycle-count">
				{entries.length
					? t(`${entries.length} 个文件`, `${entries.length} files`)
					: t('回收站为空。', 'The Recycle Bin is empty.')}
			</p>
			<ul className="aero-recycle-list">
				{entries.map((file) => (
					<li key={file.id}>
						<span className="aero-recycle-name">{file.title}</span>
						<time dateTime={new Date(file.deletedAt).toISOString()}>{formatter.format(file.deletedAt)}</time>
						<button
							type="button"
							disabled={confirm}
							onClick={() => {
								onRestore(file.id);
								status.current?.focus();
							}}
						>
							{t('还原', 'Restore')}
						</button>
					</li>
				))}
			</ul>
		</section>
	);
}
