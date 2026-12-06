import { screenPoint } from '../crt/projection';

export function workspacePoint(workspace: HTMLElement, clientX: number, clientY: number) {
	const surface = workspace.closest<HTMLElement>('.aero-surface');
	const stage = surface?.closest<HTMLElement>('.crt-stage');
	const transform = surface && getComputedStyle(surface).transform;
	if (stage && transform?.startsWith('matrix3d')) {
		const { left, top } = stage.getBoundingClientRect();
		return screenPoint(new DOMMatrixReadOnly(transform), clientX - left, clientY - top);
	}
	const rect = workspace.getBoundingClientRect();
	if (!rect.width || !rect.height) return null;
	return {
		x: ((clientX - rect.left) * workspace.clientWidth) / rect.width,
		y: ((clientY - rect.top) * workspace.clientHeight) / rect.height,
	};
}
