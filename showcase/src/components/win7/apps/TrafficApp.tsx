import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { LabworkManifest } from '../../../lib/labwork-manifest';
import { getStatsSnapshot, refreshStats, subscribeStats } from '../../../lib/stats-client';
import Icon from '../Icons';
import type { Translate } from '../model';
import '../traffic.css';

type Props = {
	manifest: LabworkManifest;
	t: Translate;
	openPage?: (path: string) => void;
};

const left = 7;
const right = 93;
const bottom = 86;
const top = 14;

export default function TrafficApp({ manifest, t, openPage }: Props) {
	const stats = useSyncExternalStore(subscribeStats, getStatsSnapshot, getStatsSnapshot);
	useEffect(() => {
		void refreshStats();
		const timer = window.setInterval(() => {
			if (!document.hidden) void refreshStats();
		}, 60_000);
		return () => window.clearInterval(timer);
	}, []);
	const [focused, setFocused] = useState<string>();
	const [hovered, setHovered] = useState<string>();
	const titles = useMemo(
		() => new Map([...manifest.projects, ...manifest.articles].map(({ url, title }) => [url, title])),
		[manifest]
	);
	const peak = Math.max(0, ...stats.daily.map(({ views }) => views));
	const points = stats.daily.map(({ date, views }, i) => ({
		date,
		views,
		x: left + ((right - left) * i) / Math.max(1, stats.daily.length - 1),
		y: bottom - (views / Math.max(1, peak)) * (bottom - top),
	}));
	const line = points.map(({ x, y }) => `${x},${y}`).join(' ');
	const current = points.find(({ date }) => date === (hovered ?? focused));
	const ranking = stats.topPages.filter(({ path }) => titles.has(path)).slice(0, 8);
	const topViews = Math.max(1, ...ranking.map(({ views }) => views));
	const local = stats.mode === 'local';
	const format = (value: number) => value.toLocaleString(t('zh-CN', 'en'));
	const statsLabel = t('近 7 天访问趋势', 'Traffic over the last 7 days');
	return (
		<section className="aero-traffic" aria-label={t('机房流量监控', 'Lab Traffic Monitor')}>
			<header className="traffic-heading">
				<Icon name="network" />
				<div>
					<h2>{t('机房流量监控', 'Lab Traffic Monitor')}</h2>
					<p>{t('任务管理器 › 联网与性能', 'Task Manager › Networking & performance')}</p>
				</div>
			</header>
			<dl className="traffic-metrics">
				<div>
					<dt>{local ? t('本机总访问', 'Local total views') : t('全站总访问', 'Site total views')}</dt>
					<dd>{format(stats.totalViews)}</dd>
				</div>
				<div>
					<dt>{t('今日访问', 'Views today')}</dt>
					<dd>{format(stats.todayViews)}</dd>
				</div>
				<div>
					<dt>{t('近 7 日峰值', '7-day peak')}</dt>
					<dd>{format(peak)}</dd>
				</div>
				<div>
					<dt>{t('数据源', 'Data source')}</dt>
					<dd className="traffic-source">
						{local ? t('本地统计', 'Local browser') : t('全站云端', 'Site-wide cloud')}
					</dd>
				</div>
			</dl>
			{local && (
				<p className="traffic-local-note">
					{t(
						'本地统计模式：仅含此浏览器的访问。绑定 Cloudflare KV 后启用全站统计。',
						'Local mode counts visits in this browser only. Bind Cloudflare KV to enable site-wide statistics.'
					)}
				</p>
			)}
			<h3>{statsLabel}</h3>
			<figure className="traffic-trend" aria-label={statsLabel}>
				<div className="traffic-graph">
					<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
						{line && (
							<>
								<polygon points={`${left},${bottom} ${line} ${right},${bottom}`} className="traffic-area" />
								<polyline points={line} className="traffic-line" vectorEffect="non-scaling-stroke" />
							</>
						)}
					</svg>
					{points.map(({ date, views, x, y }) => (
						<button
							key={date}
							type="button"
							className="traffic-point"
							style={{ left: `${x}%`, top: `${y}%` }}
							aria-label={t(`${date}：${format(views)} 次访问`, `${date}: ${format(views)} views`)}
							onMouseEnter={() => setHovered(date)}
							onMouseLeave={() => setHovered(undefined)}
							onFocus={() => setFocused(date)}
							onBlur={() => setFocused(undefined)}
							onClick={() => setFocused(date)}
						/>
					))}
				</div>
				<div className="traffic-labels" aria-hidden="true">
					{points.map(({ date }) => (
						<span key={date}>{date.slice(5)}</span>
					))}
				</div>
				<figcaption>
					{current
						? t(`${current.date} · ${format(current.views)} 次访问`, `${current.date} · ${format(current.views)} views`)
						: t('选择图中日期查看访问量', 'Select a point to see its views')}
				</figcaption>
			</figure>
			<h3>{t('热门课程与专题', 'Popular courses and deep dives')}</h3>
			{ranking.length === 0 ? (
				<p className="traffic-empty">{t('还没有课程或专题访问记录。', 'No course or deep-dive visits yet.')}</p>
			) : (
				<ol className="traffic-ranking">
					{ranking.map(({ path, views }) => (
						<li key={path}>
							<div>
								<a
									href={path}
									onClick={(event) => {
										if (!openPage || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
										event.preventDefault();
										openPage(path);
									}}
								>
									{titles.get(path)}
								</a>
								<span>{format(views)}</span>
								<div className="traffic-rank-track" aria-hidden="true">
									<div style={{ width: `${(views / topViews) * 100}%` }} />
								</div>
							</div>
						</li>
					))}
				</ol>
			)}
		</section>
	);
}
