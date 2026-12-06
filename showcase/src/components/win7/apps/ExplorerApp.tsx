import { useEffect, useRef, useState } from 'react';
import type { LabworkManifest } from '../../../lib/labwork-manifest';
import { ArchiveFrame } from './ReaderApp';
import type { Locale, Translate } from '../model';

export default function ExplorerApp({
	selection,
	manifest,
	lang,
	t,
	focus,
	escape,
}: {
	manifest: LabworkManifest;
	selection?: { slug?: string } | null;
	lang: Locale;
	t: Translate;
	focus: () => void;
	escape: () => void;
}) {
	const [tech, setTech] = useState('');
	const [course, setCourse] = useState('');
	const [query, setQuery] = useState('');
	const projects = manifest.projects.filter(
		(p) =>
			(!tech || p.tech.includes(tech)) &&
			(!course || course === p.slug) &&
			[p.title, p.description[lang], p.slug, ...p.tags, ...p.tech]
				.join(' ')
				.toLowerCase()
				.includes(query.trim().toLowerCase())
	);
	const stacks = [...new Set(manifest.projects.flatMap((p) => p.tech))].sort();
	const [selected, setSelected] = useState(selection?.slug ?? '');
	useEffect(() => {
		if (selection?.slug) setSelected(selection.slug);
	}, [selection]);
	const back = useRef<HTMLButtonElement>(null);
	const launchers = useRef(new Map<string, HTMLButtonElement>());
	const last = useRef('');
	const project = manifest.projects.find((p) => p.slug === selected);
	useEffect(() => {
		if (selected) back.current?.focus();
		else if (last.current) launchers.current.get(last.current)?.focus();
	}, [selected]);
	if (project)
		return (
			<div className="aero-reader">
				<div className="aero-reader-tools">
					<button ref={back} type="button" onClick={() => setSelected('')}>
						{t('← 返回列表', '← Back to list')}
					</button>
					<button type="button" onClick={focus}>
						{t('聚焦阅读', 'Focus reading')}
					</button>
					<a href={project.url} target="_blank" rel="noopener noreferrer">
						{t('独立页打开 ↗', 'Open standalone ↗')}
					</a>
				</div>
				<ArchiveFrame url={project.url} title={project.title} escape={escape} />
			</div>
		);
	return (
		<div className="aero-explorer">
			<aside className="aero-filters">
				<label>
					{t('搜索', 'Search')}
					<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
				</label>
				<label>
					{t('课程', 'Course')}
					<select value={course} onChange={(e) => setCourse(e.target.value)}>
						<option value="">{t('全部课程', 'All courses')}</option>
						{manifest.projects.map((p) => (
							<option key={p.slug} value={p.slug}>
								{p.title}
							</option>
						))}
					</select>
				</label>
				<label>
					{t('技术栈', 'Technology')}
					<select value={tech} onChange={(e) => setTech(e.target.value)}>
						<option value="">{t('全部技术', 'All technologies')}</option>
						{stacks.map((item) => (
							<option key={item}>{item}</option>
						))}
					</select>
				</label>
			</aside>
			<div className="aero-projects">
				<p role="status">
					{projects.length} / {manifest.projects.length} {t('个项目', 'projects')}
				</p>
				{projects.map((p) => (
					<article key={p.slug}>
						<h3>
							<button
								type="button"
								ref={(element) => {
									if (element) launchers.current.set(p.slug, element);
									else launchers.current.delete(p.slug);
								}}
								onClick={() => {
									last.current = p.slug;
									setSelected(p.slug);
								}}
							>
								{p.title}
							</button>
						</h3>
						<p>{p.description[lang]}</p>
						<small>{p.tags.join(' · ')}</small>
						<p className="aero-links">
							<a href={p.source} target="_blank" rel="noopener noreferrer">
								{t('源码', 'Source')}
							</a>
							{p.demo && (
								<a href={p.demo} target="_blank" rel="noopener noreferrer">
									{t('演示', 'Demo')}
								</a>
							)}
						</p>
					</article>
				))}
				{!projects.length && <p>{t('没有匹配的项目。', 'No matching projects.')}</p>}
			</div>
		</div>
	);
}
