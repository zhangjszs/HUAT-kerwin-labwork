const maxFrames = 2000;
const maxBytes = 2_000_000;

function snapshot(value) {
	const json = JSON.stringify(value, (_, item) => {
		if (typeof item === 'number' && !Number.isFinite(item)) throw new Error('Non-finite experiment value');
		if (item === undefined || typeof item === 'function' || typeof item === 'bigint' || typeof item === 'symbol')
			throw new Error('Non-JSON experiment value');
		if (item && typeof item === 'object' && !Array.isArray(item) && Object.getPrototypeOf(item) !== Object.prototype)
			throw new Error('Expected plain JSON object');
		return item;
	});
	if (typeof json !== 'string' || json.length > maxBytes) throw new Error('Experiment snapshot too large');
	return JSON.parse(json);
}

function freeze(value) {
	if (value && typeof value === 'object') {
		for (const item of Object.values(value)) freeze(item);
		Object.freeze(value);
	}
	return value;
}

export function runExperiment(definition, rawInput) {
	const input = freeze(snapshot(definition.normalize(snapshot(rawInput))));
	const frames = [];
	let size = 0;
	const emit = (label, state) => {
		if (frames.length >= maxFrames) throw new Error('Experiment trace limit exceeded');
		if (typeof label !== 'string' || !label || label.length > 200) throw new Error('Invalid experiment event');
		const frame = { step: frames.length, label, state: snapshot(state) };
		size += JSON.stringify(frame).length;
		if (size > maxBytes) throw new Error('Experiment trace budget exceeded');
		frames.push(frame);
	};
	const result = snapshot(definition.execute(input, emit));
	if (!frames.length) throw new Error('Experiment produced no frames');
	return freeze({
		schemaVersion: 1,
		experimentId: definition.id,
		algorithmVersion: definition.version,
		executionMode: 'browser-simulation',
		input,
		frames,
		result,
	});
}

export function serializeRun(run) {
	return JSON.stringify(run, null, 2) + '\n';
}

export function replayCursor(cursor, count, action) {
	if (!Number.isInteger(count) || count < 1) return 0;
	const current = Number.isFinite(cursor) ? Math.min(count - 1, Math.max(0, Math.trunc(cursor))) : 0;
	switch (action) {
		case 'first':
			return 0;
		case 'previous':
			return Math.max(0, current - 1);
		case 'next':
			return Math.min(count - 1, current + 1);
		case 'last':
			return count - 1;
		default:
			return current;
	}
}

export function seededRandom(seed) {
	let value = seed >>> 0;
	return () => {
		value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
		return value / 4294967296;
	};
}
