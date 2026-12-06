import { useEffect, useRef, useState } from 'react';
import type { RecentLab } from '../recent-labs';
import type { LabworkManifest } from '../../../lib/labwork-manifest';
import type { Locale, Translate } from '../model';

function embedUrl(input: string) {
	const url = new URL(input, location.origin);
	if (url.origin !== location.origin || !/^\/(?:about|(?:projects|deep-dives)\/[\w-]+)\/?$/.test(url.pathname))
		return null;
	url.searchParams.set('embed', '1');
	return url;
}

export function ArchiveFrame({ url, title, escape }: { url: string; title: string; escape: () => void }) {
	const frameUrl = embedUrl(url);
	const latestEscape = useRef(escape);
	useEffect(() => {
		latestEscape.current = escape;
	}, [escape]);
	if (!frameUrl) return null;
	return (
		<iframe
			className="aero-reader-frame"
			src={frameUrl.href}
			title={title}
			onLoad={(event) => {
				const doc = event.currentTarget.contentDocument;
				if (!doc) return;
				doc.addEventListener('keydown', (e) => {
					if (e.key === 'Escape' && !e.defaultPrevented) latestEscape.current();
				});
				doc.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
					const href = a.getAttribute('href');
					if (!href || href.startsWith('#') || !/^https?:$/.test(a.protocol)) return;
					const inside = embedUrl(a.href);
					if (inside && a.target !== '_blank') a.href = inside.href;
					else {
						a.target = '_blank';
						a.rel = 'noopener noreferrer';
					}
				});
			}}
		/>
	);
}

export default function ReaderApp({
	selection,
	recordRecent,
	manifest,
	lang,
	t,
	focus,
	escape,
}: {
	manifest: LabworkManifest;
	recordRecent: (target: RecentLab) => void;
	selection?: { slug?: string } | null;
	lang: Locale;
	t: Translate;
	focus: () => void;
	escape: () => void;
}) {
	const [slug, setSlug] = useState(selection?.slug ?? '');
	useEffect(() => {
		if (selection?.slug) setSlug(selection.slug);
	}, [selection]);
	const article = manifest.articles.find((item) => item.slug === slug);
	const articleSlug = article?.slug;
	useEffect(() => {
		if (articleSlug) recordRecent({ id: 'reader', slug: articleSlug });
	}, [articleSlug, recordRecent]);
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
							{t('打开原文 ↗', 'Open original ↗')}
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
