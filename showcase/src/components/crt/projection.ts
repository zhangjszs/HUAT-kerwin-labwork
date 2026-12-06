type Point = { x: number; y: number };

// Maps the four corners of an unrotated DOM rectangle to the projected screen quad.
export function screenMatrix([a, b, c, d]: readonly [Point, Point, Point, Point], width: number, height: number) {
	const ax = b.x - c.x,
		bx = d.x - c.x,
		cx = a.x - b.x + c.x - d.x;
	const ay = b.y - c.y,
		by = d.y - c.y,
		cy = a.y - b.y + c.y - d.y;
	const determinant = ax * by - bx * ay;
	if (Math.abs(determinant) < 1e-8 || !width || !height) return null;
	const gx = (cx * by - bx * cy) / determinant;
	const gy = (ax * cy - cx * ay) / determinant;
	const matrix = [
		(b.x - a.x + gx * b.x) / width,
		(b.y - a.y + gx * b.y) / width,
		0,
		gx / width,
		(d.x - a.x + gy * d.x) / height,
		(d.y - a.y + gy * d.y) / height,
		0,
		gy / height,
		0,
		0,
		1,
		0,
		a.x,
		a.y,
		0,
		1,
	];
	return matrix.every(Number.isFinite) ? `matrix3d(${matrix.join(',')})` : null;
}

// Inverse for a point on the z=0 local plane. Using the inverse of the
// full 4×4 matrix on a screen point with z=0 is not generally equivalent.
export function screenPoint(matrix: DOMMatrixReadOnly, x: number, y: number): Point | null {
	const a = matrix.m11 - x * matrix.m14;
	const b = matrix.m21 - x * matrix.m24;
	const c = matrix.m12 - y * matrix.m14;
	const d = matrix.m22 - y * matrix.m24;
	const determinant = a * d - b * c;
	if (Math.abs(determinant) < 1e-8) return null;
	const u = x - matrix.m41;
	const v = y - matrix.m42;
	return { x: (d * u - b * v) / determinant, y: (a * v - c * u) / determinant };
}
