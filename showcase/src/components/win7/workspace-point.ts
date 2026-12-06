export function workspacePoint(workspace: HTMLElement, clientX: number, clientY: number) {
	const rect = workspace.getBoundingClientRect();
	if (!rect.width || !rect.height) return null;
	return {
		x: ((clientX - rect.left) * workspace.clientWidth) / rect.width,
		y: ((clientY - rect.top) * workspace.clientHeight) / rect.height,
	};
}
