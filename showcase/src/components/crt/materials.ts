import { useEffect, useState } from 'react';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

function surface(wood: boolean) {
	const canvas = document.createElement('canvas');
	canvas.width = wood ? 128 : 32;
	canvas.height = wood ? 64 : 32;
	const context = canvas.getContext('2d');
	if (!context) return null;
	const image = context.createImageData(canvas.width, canvas.height);
	let seed = 2701;
	for (let y = 0; y < canvas.height; y++) {
		for (let x = 0; x < canvas.width; x++) {
			seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
			const noise = (seed >>> 24) / 255;
			const grain = Math.sin(y * 1.29 + 1.1 * Math.sin(x / 21) + 0.34 * Math.sin(x / 7 + y / 6));
			const broad = Math.sin(y / 5.1 + Math.sin(x / 42));
			const tone = wood ? 231 + grain * 8 + broad * 5 + (noise - 0.5) * 6 : 245 + (noise - 0.5) * 11;
			const i = (y * canvas.width + x) * 4;
			image.data[i] = image.data[i + 1] = image.data[i + 2] = tone;
			image.data[i + 3] = 255;
		}
	}
	context.putImageData(image, 0, 0);
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.repeat.set(wood ? 2 : 7, wood ? 5 : 7);
	return texture;
}

export function useCrtMaterials() {
	const [maps, setMaps] = useState<{ wood: CanvasTexture | null; plastic: CanvasTexture | null }>();
	useEffect(() => {
		const wood = surface(true);
		const plastic = surface(false);
		setMaps({ wood, plastic });
		return () => {
			wood?.dispose();
			plastic?.dispose();
		};
	}, []);
	return maps;
}
