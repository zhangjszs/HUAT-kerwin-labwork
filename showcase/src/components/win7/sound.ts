type Tone = [frequency: number, delay: number, duration: number, volume: number, wave?: OscillatorType, end?: number];
const sounds: Record<string, Tone[]> = {
	startup: [
		[261.63, 0, 0.25, 0.022],
		[329.63, 0.105, 0.31, 0.024],
		[392, 0.21, 0.33, 0.021],
		[523.25, 0.34, 0.42, 0.019],
	],
	click: [[780, 0, 0.065, 0.013, 'triangle', 520]],
	windowOpen: [
		[475, 0, 0.085, 0.016],
		[640, 0.055, 0.12, 0.013],
	],
	windowClose: [
		[510, 0, 0.11, 0.015],
		[345, 0.052, 0.12, 0.012],
	],
	notify: [
		[435, 0, 0.15, 0.022],
		[290, 0.075, 0.18, 0.013],
	],
	powerOff: [
		[680, 0, 0.04, 0.014, 'triangle'],
		[118, 0.019, 0.3, 0.025, 'sine', 30],
	],
	powerOn: [
		[660, 0, 0.04, 0.014, 'triangle'],
		[75, 0.025, 0.27, 0.023, 'sine', 170],
	],
};
export type Sound = 'startup' | 'click' | 'windowOpen' | 'windowClose' | 'notify' | 'powerOff' | 'powerOn';
const key = 'labos-muted';

export function storedMute() {
	try {
		return localStorage.getItem(key) === 'true';
	} catch {
		return false;
	}
}

export function createSounds() {
	let context: AudioContext | null = null;
	let output: GainNode | null = null;
	let muted = storedMute();
	let booted = false;
	let started = false;
	let unlocking: Promise<void> | undefined;
	let queued: Sound | undefined;
	function emit(name: Sound) {
		if (muted || !context || context.state !== 'running' || !output) return;
		try {
			for (const [hz, delay, length, volume, wave = 'sine', end] of sounds[name]) {
				const start = context.currentTime + delay;
				const oscillator = context.createOscillator();
				const envelope = context.createGain();
				oscillator.type = wave;
				oscillator.frequency.setValueAtTime(hz, start);
				if (end) oscillator.frequency.exponentialRampToValueAtTime(end, start + length);
				envelope.gain.setValueAtTime(0.0001, start);
				envelope.gain.exponentialRampToValueAtTime(volume, start + 0.012);
				envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
				oscillator.connect(envelope).connect(output);
				oscillator.onended = () => {
					oscillator.disconnect();
					envelope.disconnect();
				};
				oscillator.start(start);
				oscillator.stop(start + length + 0.004);
			}
		} catch {
			/* no audio must never break a desktop interaction */
		}
	}
	function startup() {
		if (!started && booted && !muted && context?.state === 'running') {
			started = true;
			emit('startup');
		}
	}
	function play(name: Exclude<Sound, 'startup'>) {
		started = true;
		if (muted) return;
		if (context?.state === 'running') emit(name);
		else if (unlocking) queued = name;
	}
	function unlock(allowStartup: boolean) {
		if (!allowStartup) started = true;
		if (muted || unlocking) return;
		try {
			if (!context) {
				if (!window.AudioContext) return;
				context = new AudioContext();
				output = context.createGain();
				output.gain.value = 0.6;
				output.connect(context.destination);
			}
			if (context.state === 'running') {
				startup();
				return;
			}
			unlocking = context
				.resume()
				.then(() => {
					if (queued) emit(queued);
					else startup();
				})
				.catch(() => {})
				.finally(() => {
					unlocking = undefined;
					queued = undefined;
				});
		} catch {
			/* not supported, or blocked by autoplay policy */
		}
	}
	return {
		play,
		unlock,
		ready: () => {
			booted = true;
			startup();
		},
		setMuted: (value: boolean) => {
			muted = value;
			if (muted) queued = undefined;
			if (output && context) output.gain.setTargetAtTime(value ? 0 : 0.6, context.currentTime, 0.015);
			try {
				localStorage.setItem(key, String(value));
			} catch {
				/* optional persistence */
			}
		},
		dispose: () => {
			const old = context;
			context = null;
			output = null;
			if (old?.state !== 'closed') void old?.close().catch(() => {});
		},
	};
}
