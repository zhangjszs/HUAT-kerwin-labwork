import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { RecentLab } from '../recent-labs';
import type { LabworkManifest } from '../../../lib/labwork-manifest';
import Icon from '../Icons';
import { ArchiveFrame } from './ReaderApp';
import type { Locale, Translate } from '../model';
import {
	entryDifficulty,
	entryTech,
	entryType,
	filterEntry,
	modes,
	sortEntries,
	sourceFolders,
	type Column,
	type Entry,
	type ExplorerMode,
	type Folder,
} from './explorer-model';

const drive = 'D:\\HUAT-Labwork';
type OpenFile = { key: string; lab?: string };
const columns: [Column, string, string][] = [
	['name', '名称', 'Name'],
	['type', '类型', 'Type'],
	['tech', '核心技术', 'Technology'],
	['difficulty', '难度', 'Difficulty'],
	['date', '日期', 'Date'],
];
const labsFor = (entry: Entry) => (entry.kind === 'project' ? (entry.item.subLabs ?? []) : []);

export default function ExplorerApp({
	manifest,
	lang,
	t,
	focus,
	escape,
	selection,
	recordRecent,
}: {
	manifest: LabworkManifest;
	lang: Locale;
	t: Translate;
	focus: () => void;
	escape: () => void;
	recordRecent: (target: RecentLab) => void;
	selection?: { slug?: string; lab?: string } | null;
}) {
	const [mode, setMode] = useState<ExplorerMode>('domain');
	const [computer, setComputer] = useState(false);
	const [folder, setFolder] = useState<string | null>(null);
	const [open, setOpen] = useState<OpenFile | null>(null);
	const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
	const [tech, setTech] = useState('');
	const [query, setQuery] = useState('');
	const [layout, setLayout] = useState<'details' | 'tiles'>('details');
	const [sortBy, setSort] = useState<{ col: Column; reverse: boolean }>({ col: 'name', reverse: false });
	const back = useRef<HTMLButtonElement>(null);
	const browser = useRef<HTMLDivElement>(null);
	const previousKey = useRef<string | null>(null);
	const restoreFromPreview = useRef(false);
	const groups = useMemo(() => sourceFolders(manifest, mode, lang), [manifest, mode, lang]);
	const all = groups.flatMap((g) => g.entries);
	const filtered = all.filter((entry) => filterEntry(entry, query, tech, lang));
	const filteredKeys = new Set(filtered.map((entry) => entry.key));
	const stacks = useMemo(() => [...new Set(manifest.projects.flatMap((p) => p.tech))].sort(), [manifest]);
	const scope = groups.find((g) => g.id === folder);
	const entry = open ? all.find((item) => item.key === open.key) : undefined;
	const entryKind = entry?.kind;
	const entrySlug = entry?.item.slug;
	useEffect(() => {
		if (entrySlug) recordRecent({ id: entryKind === 'article' ? 'reader' : 'explorer', slug: entrySlug });
	}, [entryKind, entrySlug, recordRecent]);
	const lab = entry && open?.lab ? labsFor(entry).find((item) => item.id === open.lab) : undefined;
	const browsingFolders = !scope && !query.trim() && !tech;
	const filteredFolders = browsingFolders ? groups : [];
	const entries = sortEntries(
		scope ? scope.entries.filter((item) => filteredKeys.has(item.key)) : filtered,
		sortBy.col,
		sortBy.reverse,
		lang
	);

	function setExpandedKey(key: string, on?: boolean) {
		setExpanded((value) => {
			const next = new Set(value);
			if (on ?? !next.has(key)) next.add(key);
			else next.delete(key);
			return next;
		});
	}
	function pickFolder(group: Folder) {
		setComputer(false);
		setFolder(group.id);
		setOpen(null);
		setExpandedKey('folder:' + group.id, true);
	}
	function pickDrive(top: boolean) {
		setComputer(top);
		setFolder(null);
		setOpen(null);
	}
	function pickEntry(file: Entry, labId?: string) {
		const containing = groups.find((g) => g.entries.some((item) => item.key === file.key));
		if (!containing) return;
		setComputer(false);
		setFolder(containing.id);
		setExpandedKey('folder:' + containing.id, true);
		if (labId) setExpandedKey(file.key, true);
		setOpen({ key: file.key, lab: labId });
	}

	useEffect(() => {
		if (!selection?.slug) return;
		// Opening a course from Start, Traffic or a deep link always has a known parent.
		const project = manifest.projects.find((item) => item.slug === selection.slug);
		if (!project) return;
		const parent = project.domain ?? '';
		setMode('domain');
		setComputer(false);
		setFolder(parent);
		setExpandedKey('folder:' + parent, true);
		const requestedLab = project.subLabs?.find((item) => item.id === selection.lab)?.id;
		setQuery('');
		setTech('');
		if (requestedLab) setExpandedKey('project:' + project.slug, true);
		setOpen({ key: 'project:' + project.slug, lab: requestedLab });
	}, [selection, manifest]);
	useEffect(() => {
		if (open) {
			previousKey.current = open.key;
			back.current?.focus({ preventScroll: true });
		} else if (previousKey.current && restoreFromPreview.current) {
			const target = browser.current?.querySelector<HTMLElement>(
				`[data-explorer-file="${CSS.escape(previousKey.current)}"]`
			);
			target?.focus({ preventScroll: true });
			previousKey.current = null;
			restoreFromPreview.current = false;
		}
	}, [open]);

	const slash = (
		<span aria-hidden="true" className="file-separator">
			›
		</span>
	);
	function crumb(label: string, action?: () => void) {
		return action ? (
			<button type="button" onClick={action}>
				{label}
			</button>
		) : (
			<span aria-current="location">{label}</span>
		);
	}
	function rowFile(file: Entry, tile: boolean) {
		return (
			<button
				type="button"
				data-explorer-file={file.key}
				className={tile ? 'file-tile file-item' : 'file-item'}
				onClick={() => pickEntry(file)}
			>
				<Icon name={file.kind === 'project' ? 'explorer' : 'reader'} />
				<span>
					<strong>{file.item.title}</strong>
					{tile && <small>{file.item.description[lang]}</small>}
					{tile && (
						<small>
							{entryType(file, lang)} · {entryTech(file).slice(0, 3).join(' / ')}
						</small>
					)}
				</span>
			</button>
		);
	}

	const rawUrl = entry && entry.item.url + (lab ? `#lab-${lab.id}` : '');
	return (
		<div className="aero-files" ref={browser}>
			<nav aria-label={t('地址栏', 'Address bar')} className="file-address">
				{crumb(t('计算机', 'Computer'), !computer ? () => pickDrive(true) : undefined)}
				{!computer && (
					<>
						{slash}
						{crumb(drive, scope ? () => pickDrive(false) : undefined)}
					</>
				)}
				{scope && !computer && (
					<>
						{slash}
						{crumb(scope.name, entry ? () => pickFolder(scope) : undefined)}
					</>
				)}
				{entry && (
					<>
						{slash}
						{crumb(entry.item.slug, lab ? () => pickEntry(entry) : undefined)}
					</>
				)}
				{lab && (
					<>
						{slash}
						{crumb(lab.title)}
					</>
				)}
			</nav>
			{computer ? (
				<div className="file-root">
					<button type="button" className="file-tile file-item" onClick={() => pickDrive(false)}>
						<Icon name="explorer" /> <strong>{drive}</strong>
					</button>
				</div>
			) : (
				<>
					<div className="file-tools">
						<label>
							<span>{t('视图', 'View')}</span>
							<select
								value={mode}
								onChange={(e) => {
									const next = modes.find(([id]) => id === e.target.value)?.[0];
									if (!next) return;
									setMode(next);
									pickDrive(false);
									setExpanded(new Set());
								}}
							>
								{modes.map(([id, zh, en]) => (
									<option key={id} value={id}>
										{t(zh, en)}
									</option>
								))}
							</select>
						</label>
						<label>
							<span>{t('搜索', 'Search')}</span>
							<input
								type="search"
								value={query}
								onChange={(e) => {
									setQuery(e.target.value);
									setOpen(null);
								}}
							/>
						</label>
						<label>
							<span>{t('技术栈', 'Technology stack')}</span>
							<select
								value={tech}
								onChange={(e) => {
									setTech(e.target.value);
									setOpen(null);
								}}
							>
								<option value="">{t('全部技术', 'All technologies')}</option>
								{stacks.map((item) => (
									<option key={item}>{item}</option>
								))}
							</select>
						</label>
						<div className="file-layout" role="group" aria-label={t('列表布局', 'List layout')}>
							<button type="button" aria-pressed={layout === 'details'} onClick={() => setLayout('details')}>
								{t('详细信息', 'Details')}
							</button>
							<button type="button" aria-pressed={layout === 'tiles'} onClick={() => setLayout('tiles')}>
								{t('平铺', 'Tiles')}
							</button>
						</div>
					</div>
					<div className="file-split">
						<nav className="file-tree" aria-label={t('目录树', 'Folder tree')}>
							<ul>
								{groups.map((g) => {
									const key = 'folder:' + g.id;
									const show = expanded.has(key);
									return (
										<li key={g.id}>
											<div className="file-tree-row">
												<Toggle label={g.name} t={t} expanded={show} onChange={() => setExpandedKey(key)} />
												<button
													type="button"
													aria-current={folder === g.id && !open ? 'location' : undefined}
													onClick={() => pickFolder(g)}
												>
													<Icon name="reader" />
													{g.name}
												</button>
											</div>
											{show && (
												<ul>
													{g.entries
														.filter((item) => filteredKeys.has(item.key))
														.map((file) => {
															const labs = labsFor(file);
															const showLabs = expanded.has(file.key);
															return (
																<li key={file.key}>
																	<div className="file-tree-row">
																		{labs.length > 0 && (
																			<Toggle
																				t={t}
																				label={file.item.title}
																				expanded={showLabs}
																				onChange={() => setExpandedKey(file.key)}
																			/>
																		)}
																		<button
																			type="button"
																			title={file.item.title}
																			aria-current={open?.key === file.key && !lab ? 'location' : undefined}
																			onClick={() => pickEntry(file)}
																		>
																			<Icon name="explorer" />
																			{file.item.title}
																		</button>
																	</div>
																	{showLabs && labs.length > 0 && (
																		<ul>
																			{labs.map((item) => (
																				<li key={item.id}>
																					<button
																						type="button"
																						title={item.title}
																						aria-current={
																							open?.key === file.key && lab?.id === item.id ? 'location' : undefined
																						}
																						onClick={() => pickEntry(file, item.id)}
																					>
																						{item.title}
																					</button>
																				</li>
																			))}
																		</ul>
																	)}
																</li>
															);
														})}
												</ul>
											)}
										</li>
									);
								})}
							</ul>
						</nav>
						{entry && rawUrl ? (
							<div className="aero-reader file-preview">
								<div className="aero-reader-tools">
									<button
										ref={back}
										type="button"
										onClick={() => {
											restoreFromPreview.current = true;
											setOpen(null);
										}}
									>
										{t('← 返回列表', '← Back to list')}
									</button>
									<button type="button" onClick={focus}>
										{t('聚焦阅读', 'Focus reading')}
									</button>
									<a href={rawUrl} target="_blank" rel="noopener noreferrer">
										{t('独立页打开 ↗', 'Open standalone ↗')}
									</a>
									{entry.kind === 'project' && (
										<a href={entry.item.source} target="_blank" rel="noopener noreferrer">
											{t('源码', 'Source')}
										</a>
									)}
									{entry.kind === 'project' && entry.item.demo && (
										<a href={entry.item.demo} target="_blank" rel="noopener noreferrer">
											{t('演示', 'Demo')}
										</a>
									)}
								</div>
								<ArchiveFrame key={rawUrl} url={rawUrl} title={lab?.title ?? entry.item.title} escape={escape} />
							</div>
						) : (
							<div className="file-list">
								{!browsingFolders && (
									<p className="file-count" role="status">
										{entries.length} {t('项', 'items')}
									</p>
								)}
								{layout === 'tiles' ? (
									<div className="file-tiles">
										{filteredFolders.map((g) => (
											<button key={g.id} type="button" className="file-tile file-item" onClick={() => pickFolder(g)}>
												<Icon name="reader" />
												<span>
													<strong>{g.name}</strong>
													<small>
														{g.entries.length} {t('项', 'items')}
													</small>
												</span>
											</button>
										))}
										{!browsingFolders && entries.map((file) => <div key={file.key}>{rowFile(file, true)}</div>)}
									</div>
								) : (
									<table className="file-details">
										<thead>
											<tr>
												{columns.map(([id, zh, en]) => (
													<th
														key={id}
														scope="col"
														aria-sort={
															!browsingFolders && sortBy.col === id
																? sortBy.reverse
																	? 'descending'
																	: 'ascending'
																: undefined
														}
													>
														<button
															type="button"
															disabled={browsingFolders}
															onClick={() =>
																setSort((p) => ({ col: id, reverse: p.col === id ? !p.reverse : id === 'date' }))
															}
														>
															{t(zh, en)}
															{!browsingFolders && sortBy.col === id && (
																<span aria-hidden="true">{sortBy.reverse ? ' ▾' : ' ▴'}</span>
															)}
														</button>
													</th>
												))}
											</tr>
										</thead>
										<tbody>
											{filteredFolders.map((g) => (
												<DetailRow
													key={g.id}
													labels={columns.map(([, zh, en]) => t(zh, en))}
													values={[
														<button type="button" className="file-item" onClick={() => pickFolder(g)}>
															<Icon name="reader" />
															{g.name}
														</button>,
														t('文件夹', 'Folder'),
														'—',
														'—',
														'—',
													]}
												/>
											))}
											{!browsingFolders &&
												entries.map((file) => (
													<DetailRow
														key={file.key}
														labels={columns.map(([, zh, en]) => t(zh, en))}
														values={[
															rowFile(file, false),
															entryType(file, lang),
															entryTech(file).join(' / ') || '—',
															entryDifficulty(file, lang) ?? '—',
															file.item.date || (file.kind === 'project' && file.item.term) || '—',
														]}
													/>
												))}
										</tbody>
									</table>
								)}
								{!browsingFolders && entries.length === 0 && (
									<p className="file-count">{t('没有匹配的文件。', 'No matching files.')}</p>
								)}
							</div>
						)}
					</div>
				</>
			)}
		</div>
	);
}

function Toggle({
	t,
	label,
	expanded,
	onChange,
}: {
	t: Translate;
	label: string;
	expanded: boolean;
	onChange: () => void;
}) {
	return (
		<button
			type="button"
			className="file-disclosure"
			aria-expanded={expanded}
			aria-label={expanded ? t('折叠 ', 'Collapse ') + label : t('展开 ', 'Expand ') + label}
			onClick={onChange}
		>
			<span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
		</button>
	);
}

function DetailRow({ labels, values }: { labels: string[]; values: ReactNode[] }) {
	return (
		<tr>
			{values.map((value, i) => (
				<td key={i} data-label={labels[i]}>
					{value}
				</td>
			))}
		</tr>
	);
}
