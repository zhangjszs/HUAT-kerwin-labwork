import { useState } from 'react';
import type { LabworkManifest } from '../../../lib/labwork-manifest';
import type { Locale, Translate } from '../model';

export function ArchiveFrame({ url, title, escape }: { url: string; title: string; escape: () => void }) {
	return (
		<iframe
			className="aero-reader-frame"
			src={url}
			title={title}
			onLoad={(event) => {
				const frame = event.currentTarget;
				try {
					const doc = frame.contentDocument;
					doc?.addEventListener('keydown', (e) => {
						if (e.key === 'Escape') escape();
					});
					doc?.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
						if (a.origin !== location.origin) {
							a.target = '_blank';
							a.rel = 'noopener noreferrer';
						}
					});
				} catch {
					/* A document outside the archive remains isolated by origin. */
				}
			}}
		/>
	);
}

export default function ReaderApp({
	manifest,
	lang,
	t,
	focus,
	escape,
}: {
	manifest: LabworkManifest;
	lang: Locale;
	t: Translate;
	focus: () => void;
	escape: () => void;
}) {
	const [slug, setSlug] = useState('');
	const article = manifest.articles.find((item) => item.slug === slug);
	return (
		<div className="aero-reader">
			<div className="aero-reader-tools">
				<label>
					{t('文章', 'Article')}{' '}
					<select
						value={slug}
						onChange={(event) => {
							setSlug(event.target.value);
							if (event.target.value) focus();
						}}
					>
						<option value="">{t('选择文章', 'Choose an article')}</option>
						{manifest.articles.map((item) => (
							<option key={item.slug} value={item.slug}>
								{item.title}
							</option>
						))}
					</select>
				</label>
				{article && (
					<>
						<button type="button" onClick={focus}>
							{t('聚焦阅读', 'Focus reading')}
						</button>
						<a href={article.url} target="_blank" rel="noopener">
							{t('打开原文', 'Open original')}
						</a>
					</>
				)}
			</div>
			{article ? (
				<ArchiveFrame url={article.url} title={article.title} escape={escape} />
			) : (
				<ul className="aero-reader-list">
					{manifest.articles.map((item) => (
						<li key={item.slug}>
							<button
								type="button"
								onClick={() => {
									setSlug(item.slug);
									focus();
								}}
							>
								{item.title}
							</button>
							<p>{item.description[lang]}</p>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
