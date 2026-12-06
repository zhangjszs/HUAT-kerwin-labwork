import type { LabworkManifest } from '../../../lib/labwork-manifest';
import Icon from '../Icons';
import { workstationLabel, type Translate } from '../model';

export default function SystemInfoApp({ manifest, t }: { manifest: LabworkManifest; t: Translate }) {
	return (
		<div className="aero-system-info">
			<p className="aero-system-breadcrumb">
				{t('控制面板 › 系统和安全 › 系统', 'Control Panel › System and Security › System')}
			</p>
			<header>
				<Icon name="system" />
				<h2>{t('查看有关此计算机的基本信息', 'View basic information about your computer')}</h2>
			</header>
			<dl>
				<dt>{t('系统', 'System')}</dt>
				<dd>HUAT LabOS (Aero Edition)</dd>
				<dt>{t('机房编号', 'Lab computer')}</dt>
				<dd>HUAT-PC042</dd>
				<dt>{t('引擎', 'Engine')}</dt>
				<dd>Astro 7 · React 19 · Three.js (Procedural CRT)</dd>
				<dt>{t('档案规模', 'Archive size')}</dt>
				<dd>
					{t(
						`${manifest.projects.length} 个课程项目 · ${manifest.articles.length} 篇深入解析`,
						`${manifest.projects.length} course projects · ${manifest.articles.length} deep dives`
					)}
				</dd>
			</dl>
			<nav aria-label={t('工作站与联系', 'Workstation and contact')}>
				<a className="aero-system-workstation" href={manifest.workstation} target="_blank" rel="noopener noreferrer">
					{t(...workstationLabel)} ↗
				</a>
				<a className="aero-system-workstation" href={manifest.source} target="_blank" rel="noopener noreferrer">
					{t('GitHub 源码仓库', 'GitHub source repository')} ↗
				</a>
				<a
					className="aero-system-workstation"
					href={manifest.about + '#contact'}
					target="_blank"
					rel="noopener noreferrer"
				>
					{t('联系我 / 关于我', 'Contact / About me')} ↗
				</a>
			</nav>
		</div>
	);
}
