import { useEffect, useId, useState } from 'react';
import './clock-flyout.css';

type Props = { lang: 'zh' | 'en'; onClose: () => void };

export default function ClockFlyout({ lang, onClose }: Props) {
	const locale = lang === 'zh' ? 'zh-CN' : 'en-US';
	const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
	const [now, setNow] = useState(() => new Date());
	const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
	const titleId = useId();
	useEffect(() => {
		const timer = window.setInterval(() => setNow(new Date()), 1000);
		return () => window.clearInterval(timer);
	}, []);
	const firstWeekday = lang === 'zh' ? 1 : 0;
	const offset = (month.getDay() - firstWeekday + 7) % 7;
	const shownMonth = month.getMonth();
	const shownYear = month.getFullYear();
	const monthName = month.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
	const time = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
	const currentLabel = now.toLocaleDateString(locale, { dateStyle: 'full' });
	const hours = (now.getHours() % 12) + now.getMinutes() / 60;
	const minutes = now.getMinutes() + now.getSeconds() / 60;
	const seconds = now.getSeconds();
	function page(direction: number) {
		setMonth(new Date(shownYear, shownMonth + direction, 1));
	}
	return (
		<div className="aero-clock-flyout" role="dialog" aria-labelledby={titleId}>
			<header className="aero-clock-header">
				<strong id={titleId}>{t('日期和时间', 'Date and time')}</strong>
				<button type="button" onClick={onClose} aria-label={t('关闭日期和时间', 'Close date and time')}>
					×
				</button>
			</header>
			<div className="aero-clock-body">
				<div className="aero-clock-calendar">
					<div className="aero-clock-pager">
						<button type="button" onClick={() => page(-1)} aria-label={t('上个月', 'Previous month')}>
							‹
						</button>
						<strong aria-live="polite">{monthName}</strong>
						<button type="button" onClick={() => page(1)} aria-label={t('下个月', 'Next month')}>
							›
						</button>
					</div>
					<table aria-label={monthName}>
						<thead>
							<tr>
								{Array.from({ length: 7 }, (_, i) => {
									const day = new Date(2023, 0, 1 + ((firstWeekday + i) % 7));
									return (
										<th key={i} scope="col">
											{day.toLocaleDateString(locale, { weekday: 'short' })}
										</th>
									);
								})}
							</tr>
						</thead>
						<tbody>
							{Array.from({ length: 6 }, (_, row) => (
								<tr key={row}>
									{Array.from({ length: 7 }, (_, column) => {
										const day = new Date(shownYear, shownMonth, row * 7 + column - offset + 1);
										const today =
											day.getFullYear() === now.getFullYear() &&
											day.getMonth() === now.getMonth() &&
											day.getDate() === now.getDate();
										return (
											<td
												key={column}
												aria-current={today ? 'date' : undefined}
												data-outside={day.getMonth() !== shownMonth}
											>
												{day.getDate()}
											</td>
										);
									})}
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<div className="aero-clock-face">
					<svg viewBox="0 0 120 120" role="img" aria-label={t('模拟时钟', 'Analog clock')}>
						<circle cx="60" cy="60" r="55" className="aero-clock-rim" />
						<circle cx="60" cy="60" r="49" className="aero-clock-dial" />
						{Array.from({ length: 60 }, (_, i) => (
							<line
								key={i}
								x1="60"
								x2="60"
								y1={i % 5 === 0 ? 16 : 18}
								y2={i % 5 === 0 ? 22 : 21}
								className={i % 5 === 0 ? 'aero-clock-mark-hour' : 'aero-clock-mark'}
								transform={`rotate(${i * 6} 60 60)`}
							/>
						))}
						<line
							x1="60"
							x2="60"
							y1="63"
							y2="33"
							transform={`rotate(${hours * 30} 60 60)`}
							className="aero-clock-hour"
						/>
						<line
							x1="60"
							x2="60"
							y1="65"
							y2="24"
							transform={`rotate(${minutes * 6} 60 60)`}
							className="aero-clock-minute"
						/>
						<line
							x1="60"
							x2="60"
							y1="68"
							y2="23"
							transform={`rotate(${seconds * 6} 60 60)`}
							className="aero-clock-second"
						/>
						<circle cx="60" cy="60" r="3" className="aero-clock-pin" />
					</svg>
					<span className="aero-clock-live">{time}</span>
				</div>
			</div>
			<footer className="aero-clock-today">
				<button type="button" onClick={() => setMonth(new Date(now.getFullYear(), now.getMonth(), 1))}>
					{t('今天', 'Today')} · {currentLabel}
				</button>
			</footer>
		</div>
	);
}
