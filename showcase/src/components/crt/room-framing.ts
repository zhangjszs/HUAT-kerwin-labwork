import { Vector3 } from 'three';
import { stationXs, worktopY } from './station-layout';

export const roomCamera: [number, number, number] = [2.9, 1.55, 14.2];
export const roomFov = 52;
export const roomTarget = new Vector3(0, -1.03, 0.3);
export const maxOrbitDistance = 18;
const outward = new Vector3(...roomCamera).sub(roomTarget).normalize();
const right = new Vector3(0, 1, 0).cross(outward).normalize();
const up = new Vector3().crossVectors(outward, right);

// Fit the furniture, not the walls: the poster can crop before a station does.
const bounds = stationXs.flatMap((x) => [
	...[-2.9, 2.9].flatMap((dx) => [-2.3, 2.3].map((z) => new Vector3(x + dx, worktopY, z))),
	...[-1.56, 1.56].map((dx) => new Vector3(x + dx, 0.12, 0.98)),
	...[-1.2, 0.34].map((dx) => new Vector3(x + dx, -6, 4.19)),
	...[-2.72, 2.56].map((dx) => new Vector3(x + dx, -6, 1.97)),
]);
const projected = bounds.map((point) => {
	const offset = point.clone().sub(roomTarget);
	return { x: Math.abs(offset.dot(right)), y: Math.abs(offset.dot(up)), z: offset.dot(outward) };
});

export function frameRoom(aspect: number) {
	const ratio = Math.max(0.2, aspect);
	const marginX = 0.95;
	const marginY = 0.93;
	const tangent = Math.tan((roomFov * Math.PI) / 360);
	const fit = Math.max(...projected.map(({ x, y, z }) => z + Math.max(x / (ratio * marginX), y / marginY) / tangent));
	const radius = Math.min(maxOrbitDistance, Math.max(13.6, fit));
	const requiredTan = Math.max(
		...projected.map(({ x, y, z }) => Math.max(x / (ratio * marginX), y / marginY) / (radius - z))
	);
	const fov = Math.min(72, Math.max(roomFov, (Math.atan(requiredTan) * 360) / Math.PI));
	return { fov, position: outward.clone().multiplyScalar(radius).add(roomTarget) };
}
