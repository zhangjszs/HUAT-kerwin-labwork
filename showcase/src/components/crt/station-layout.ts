import { PlaneGeometry } from 'three';

// Room-space dimensions. The same CRT, desk, tower and stool frame are used by all three seats.
export const stationXs = [-5.8, 0, 5.8] as const;
export const worktopY = -2.76;
export const monitorScale = 0.52;
export const monitorY = worktopY + 2.762 * monitorScale;
export const monitorZ = 0.16;
export const crtScreen = {
	width: 5.12 * monitorScale,
	height: 3.84 * monitorScale,
	centerY: monitorY + 0.36 * monitorScale,
	edgeZ: monitorZ + 1.5 * monitorScale,
	centerZ: monitorZ + 1.73 * monitorScale,
};

export function makeScreenGeometry(
	width = crtScreen.width,
	height = crtScreen.height,
	sag = crtScreen.centerZ - crtScreen.edgeZ
) {
	const radius = (width ** 2 / 4 + height ** 2 / 4 + sag ** 2) / (2 * sag);
	const surface = new PlaneGeometry(width, height, 28, 22);
	const points = surface.attributes.position!;
	for (let i = 0; i < points.count; i++) {
		const radiusAtPointSquared = points.getX(i) ** 2 + points.getY(i) ** 2;
		points.setZ(i, Math.sqrt(radius ** 2 - radiusAtPointSquared) - radius);
	}
	surface.computeVertexNormals();
	surface.computeBoundingSphere();
	return surface;
}
