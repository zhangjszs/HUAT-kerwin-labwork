import type { Translate } from '../model';
import { ArchiveFrame } from './ReaderApp';

export default function NotepadApp({ url, t, escape }: { url: string; t: Translate; escape: () => void }) {
	return (
		<div className="aero-reader">
			<div className="aero-reader-tools">
				<a href={url} target="_blank" rel="noopener">
					{t('打开原文 ↗', 'Open original ↗')}
				</a>
			</div>
			<ArchiveFrame url={url} title={t('个人简介与学习路线', 'Profile and learning route')} escape={escape} />
		</div>
	);
}
