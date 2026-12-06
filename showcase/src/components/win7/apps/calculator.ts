export type Arithmetic = '+' | '-' | '*' | '/';
export type StandardKey =
	| Arithmetic
	| '='
	| 'clear'
	| 'backspace'
	| 'sign'
	| '.'
	| '0'
	| '1'
	| '2'
	| '3'
	| '4'
	| '5'
	| '6'
	| '7'
	| '8'
	| '9';

export type StandardState = {
	entry: string;
	stored: number | null;
	operator: Arithmetic | null;
	replace: boolean;
	error: 'divide-zero' | 'overflow' | null;
};

export function standardInitial(): StandardState {
	return { entry: '0', stored: null, operator: null, replace: false, error: null };
}

function calculate(left: number, right: number, operator: Arithmetic) {
	switch (operator) {
		case '+':
			return left + right;
		case '-':
			return left - right;
		case '*':
			return left * right;
		case '/':
			return left / right;
	}
}

export function standardStep(previous: StandardState, key: StandardKey): StandardState {
	if (key === 'clear') return standardInitial();
	const state = previous.error ? standardInitial() : previous;
	if (key === 'backspace') {
		if (state.replace) return state;
		const entry = state.entry.slice(0, -1);
		return { ...state, entry: entry && entry !== '-' ? entry : '0' };
	}
	if (key === 'sign') {
		const entry = state.operator && state.replace ? '0' : state.entry;
		return { ...state, entry: entry.startsWith('-') ? entry.slice(1) : '-' + entry, replace: entry.includes('e') };
	}
	if (key === '.' || /^[0-9]$/.test(key)) {
		const old = state.replace ? '0' : state.entry;
		const entry =
			key === '.'
				? old.includes('.')
					? old
					: old + '.'
				: old === '0' || old === '-0'
					? old.slice(0, -1) + key
					: old + key;
		if (entry.replace(/[^0-9]/g, '').length > 15) return state;
		return { ...state, entry, replace: false };
	}
	if (key !== '=' && key !== '+' && key !== '-' && key !== '*' && key !== '/') return state;
	if (key === '=' && !state.operator) return state;
	let entry = state.entry;
	if (state.stored !== null && state.operator && !state.replace) {
		const right = Number(entry);
		if (state.operator === '/' && right === 0) return { ...standardInitial(), error: 'divide-zero' };
		const result = calculate(state.stored, right, state.operator);
		if (!Number.isFinite(result)) return { ...standardInitial(), error: 'overflow' };
		const rounded = Number(result.toPrecision(15));
		entry = String(Number.isFinite(rounded) ? rounded : result);
	}
	if (key === '=') return { ...standardInitial(), entry, replace: true };
	return { entry, stored: Number(entry), operator: key, replace: true, error: null };
}

export const calculatorBases = [16, 10, 8, 2] as const;
export type CalcBase = (typeof calculatorBases)[number];
export type BinaryBitOp = 'AND' | 'OR' | 'XOR' | '<<' | '>>';
export type BitOp = BinaryBitOp | 'NOT';

export function parseWord(input: string, radix: CalcBase, signed: boolean): number | null {
	const text = input.trim().toUpperCase();
	if (!text || text.length > 33) return null;
	const negative = text[0] === '-';
	if (negative && (radix !== 10 || !signed)) return null;
	const digits = negative ? text.slice(1) : text;
	if (!digits) return null;
	let value = 0;
	const limit = signed && radix === 10 ? (negative ? 0x80000000 : 0x7fffffff) : 0xffffffff;
	for (const char of digits) {
		const digit = '0123456789ABCDEF'.indexOf(char);
		if (digit < 0 || digit >= radix) return null;
		value = value * radix + digit;
		if (value > limit) return null;
	}
	return (negative ? -value : value) >>> 0;
}

export function wordString(word: number, radix: CalcBase, signed: boolean) {
	const value = radix === 10 && signed ? word | 0 : word >>> 0;
	return value.toString(radix).toUpperCase();
}

export function wordFormats(word: number, signed: boolean) {
	return {
		hex: wordString(word, 16, signed),
		dec: wordString(word, 10, signed),
		oct: wordString(word, 8, signed),
		bin: wordString(word, 2, signed),
	};
}

export function bitwise(left: number, operator: BitOp, right = 0, signed = true): number | null {
	if ((operator === '<<' || operator === '>>') && (!Number.isInteger(right) || right < 0 || right > 31)) return null;
	switch (operator) {
		case 'AND':
			return (left & right) >>> 0;
		case 'OR':
			return (left | right) >>> 0;
		case 'XOR':
			return (left ^ right) >>> 0;
		case 'NOT':
			return ~left >>> 0;
		case '<<':
			return (left << right) >>> 0;
		case '>>':
			return signed ? (left >> right) >>> 0 : left >>> right;
	}
}

export type ProgrammerState = {
	radix: CalcBase;
	signed: boolean;
	word: number;
	entry: string | null;
	stored: number | null;
	operator: BinaryBitOp | null;
	error: 'invalid-word' | 'invalid-shift' | null;
};

export type ProgrammerAction =
	| { type: 'input' | 'digit'; text: string }
	| { type: 'radix'; radix: CalcBase }
	| { type: 'signed'; signed: boolean }
	| { type: 'operation'; operator: BitOp }
	| { type: 'clear' }
	| { type: 'equals' }
	| { type: 'backspace' };

export function programmerInitial(): ProgrammerState {
	return { radix: 10, signed: true, word: 0, entry: null, stored: null, operator: null, error: null };
}

export function programmerStep(state: ProgrammerState, action: ProgrammerAction): ProgrammerState {
	switch (action.type) {
		case 'clear':
			return { ...programmerInitial(), radix: state.radix, signed: state.signed };
		case 'radix':
			return {
				...state,
				radix: action.radix,
				entry: state.entry !== null && !state.error ? wordString(state.word, action.radix, state.signed) : null,
				error: null,
			};
		case 'signed':
			return {
				...state,
				signed: action.signed,
				entry: state.entry !== null && !state.error ? wordString(state.word, state.radix, action.signed) : null,
				error: null,
			};
		case 'input':
		case 'digit':
		case 'backspace': {
			const typed =
				action.type === 'input'
					? action.text
					: action.type === 'digit'
						? (state.entry ?? '') + action.text
						: (state.entry ?? '').slice(0, -1);
			if (typed.length > 33) return state;
			const entry = typed.toUpperCase();
			const word = entry === '' ? 0 : parseWord(entry, state.radix, state.signed);
			return { ...state, entry, word: word ?? state.word, error: word === null ? 'invalid-word' : null };
		}
		case 'operation':
		case 'equals': {
			if (state.error) return state;
			const op = action.type === 'operation' ? action.operator : null;
			if (op === 'NOT') {
				const word = bitwise(state.word, 'NOT') ?? state.word;
				return { ...state, word, entry: state.operator ? wordString(word, state.radix, state.signed) : null };
			}
			let word = state.word;
			if (state.operator && state.stored !== null && state.entry !== null) {
				const result = bitwise(state.stored, state.operator, state.word, state.signed);
				if (result === null) return { ...state, error: 'invalid-shift' };
				word = result;
			}
			if (op === null) {
				if (state.operator && state.entry === null) return state;
				return { ...state, word, entry: null, operator: null, stored: null };
			}
			return { ...state, word, entry: null, stored: word, operator: op };
		}
	}
}
