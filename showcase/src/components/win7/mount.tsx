import { createRoot } from 'react-dom/client';
import type { LabworkManifest } from '../../lib/labwork-manifest';
import Win7Desktop from './Win7Desktop';

export function mount(host: HTMLElement, classic: HTMLElement) {
	const manifest = JSON.parse(host.dataset.manifest ?? '{}') as LabworkManifest;
	createRoot(host).render(
		<Win7Desktop
			manifest={manifest}
			ready={() => {
				host.hidden = false;
				classic.hidden = true;
			}}
		/>
	);
}
