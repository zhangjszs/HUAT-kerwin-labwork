import { useLayoutEffect, useRef } from 'react';
import { ArchiveFrame } from './apps/ReaderApp';
import type { Translate } from './model';

export default function RoomArchive({
	title,
	url,
	close,
	t,
}: {
	title: string;
	url: string;
	close: () => void;
	t: Translate;
}) {
	const drawer = useRef<HTMLDialogElement>(null);
	const dismiss = useRef<HTMLButtonElement>(null);
	useLayoutEffect(() => {
		const element = drawer.current;
		element?.showModal();
		dismiss.current?.focus();
		return () => element?.close();
	}, []);
	return (
		<dialog
			className="room-archive"
			ref={drawer}
			aria-labelledby="room-archive-title"
			onCancel={(event) => {
				event.preventDefault();
				close();
			}}
		>
			<header>
				<button type="button" ref={dismiss} onClick={close}>
					{t('← 退回机房', '← Back to the room')}
				</button>
				<h2 id="room-archive-title">{title}</h2>
				<a href={url} target="_blank" rel="noopener noreferrer">
					{t('独立页打开 ↗', 'Open standalone ↗')}
				</a>
			</header>
			<ArchiveFrame url={url} title={title} escape={close} />
		</dialog>
	);
}
