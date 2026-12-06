import { useEffect, useState } from 'react';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

function surface(kind: 'plastic' | 'tile' | 'board' | 'badge', station = '042') {
	const canvas = document.createElement('canvas');
	canvas.width = kind === 'board' ? 768 : kind === 'badge' ? 192 : 128;
	canvas.height = kind === 'board' ? 240 : kind === 'badge' ? 64 : 128;
	const context = canvas.getContext('2d');
	if (!context) return null;
	const { width, height } = canvas;
	if (kind === 'board') {
		context.fillStyle = '#23568d';
		context.fillRect(0, 0, width, height);
		context.strokeStyle = '#edf4fa';
		context.lineWidth = 4;
		context.strokeRect(9, 9, width - 18, height - 18);
		context.fillStyle = '#fff';
		context.font = 'bold 48px "Noto Sans CJK SC", "Microsoft YaHei", "PingFang SC", sans-serif';
		context.textAlign = 'center';
		context.fillText('计算机实验室管理规定', width / 2, 63);
		context.fillRect(80, 79, width - 160, 2);
		context.font = '23px "Noto Sans CJK SC", "Microsoft YaHei", "PingFang SC", sans-serif';
		[
			'一、按编号就座，遵守上机秩序',
			'二、禁止携带食品、饮料进入机房',
			'三、爱护设备，未经许可不得改动接线',
			'四、实验结束后关机并整理桌面',
		].forEach((line, i) => context.fillText(line, width / 2, 112 + i * 30));
	} else if (kind === 'badge') {
		context.fillStyle = '#795f48';
		context.fillRect(0, 0, width, height);
		context.fillStyle = '#215789';
		context.strokeStyle = '#e8f5ff';
		context.lineWidth = 4;
		context.beginPath();
		context.roundRect(3, 3, width - 6, height - 6, 12);
		context.fill();
		context.stroke();
		context.fillStyle = '#f6fbff';
		context.font = 'bold 48px monospace';
		context.textAlign = 'center';
		context.fillText(station, width / 2, 49);
	} else {
		const image = context.createImageData(width, height);
		let seed = 2701;
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
				const noise = (seed >>> 24) / 255 - 0.5;
				const tone =
					kind === 'tile'
						? x <= 2 || y <= 2
							? 158
							: 228 + noise * 20 - 6 * Math.sin((x + y) / 23)
						: 238 + noise * 18 + 3 * Math.sin(x / 7) * Math.sin(y / 8);
				const i = (y * width + x) * 4;
				image.data[i] = image.data[i + 1] = image.data[i + 2] = tone;
				image.data[i + 3] = 255;
			}
		}
		context.putImageData(image, 0, 0);
	}
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	if (kind === 'tile' || kind === 'plastic') {
		texture.wrapS = texture.wrapT = RepeatWrapping;
		texture.repeat.set(kind === 'tile' ? 12 : 5, kind === 'tile' ? 9 : 5);
	}
	texture.anisotropy = 4;
	return texture;
}

export function useCrtMaterials(scope: 'monitor' | 'room' = 'monitor') {
	const [maps, setMaps] = useState<{
		plastic?: CanvasTexture | null;
		tile?: CanvasTexture | null;
		board?: CanvasTexture | null;
		badge?: CanvasTexture | null;
		leftBadge?: CanvasTexture | null;
		rightBadge?: CanvasTexture | null;
	}>();
	useEffect(() => {
		const textures =
			scope === 'room'
				? {
						tile: surface('tile'),
						board: surface('board'),
						badge: surface('badge'),
						leftBadge: surface('badge', '041'),
						rightBadge: surface('badge', '043'),
					}
				: { plastic: surface('plastic') };
		setMaps(textures);
		return () => Object.values(textures).forEach((texture) => texture?.dispose());
	}, [scope]);
	return maps;
}

// Sample a small glyph mask into spaced red diodes; textures are replaced only when labels change.
export function useTrafficMarquee(statsLabel: string, popularLabel: string) {
	const [map, setMap] = useState<CanvasTexture>();
	useEffect(() => {
		const mask = document.createElement('canvas');
		mask.width = 300;
		mask.height = 49;
		const glyphs = mask.getContext('2d', { willReadFrequently: true });
		const canvas = document.createElement('canvas');
		canvas.width = mask.width * 3;
		canvas.height = mask.height * 3;
		const pixels = canvas.getContext('2d');
		if (!glyphs || !pixels) return;
		const { width, height } = mask;
		glyphs.fillStyle = '#fff';
		glyphs.font = 'bold 20px "Noto Sans CJK SC", "Microsoft YaHei", "PingFang SC", sans-serif';
		glyphs.textBaseline = 'middle';
		glyphs.fillText(statsLabel, 7, 13, width - 14);
		glyphs.fillText(popularLabel, 7, 36, width - 14);
		const alpha = glyphs.getImageData(0, 0, width, height).data;

		pixels.fillStyle = '#200709';
		pixels.fillRect(0, 0, canvas.width, canvas.height);
		for (let y = 2; y < height - 2; y++) {
			for (let x = 2; x < width - 2; x++) {
				const a = alpha[(y * width + x) * 4 + 3]! / 255;
				if (a > 0.11) {
					pixels.fillStyle = 'rgba(255,44,20,' + (0.36 + a * 0.5) + ')';
					pixels.fillRect(x * 3, y * 3, 3, 3);
				}
				pixels.fillStyle = a > 0.11 ? 'rgb(255,' + Math.round(35 + a * 74) + ',33)' : '#330a0d';
				pixels.fillRect(x * 3, y * 3, 2, 2);
			}
		}
		const texture = new CanvasTexture(canvas);
		texture.colorSpace = SRGBColorSpace;
		texture.anisotropy = 4;
		texture.needsUpdate = true;
		setMap(texture);
		return () => texture.dispose();
	}, [statsLabel, popularLabel]);
	return map;
}
