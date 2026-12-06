import test from 'node:test';
import assert from 'node:assert/strict';
import {
	bitwise,
	parseWord,
	programmerInitial,
	programmerStep,
	standardInitial,
	standardStep,
	wordFormats,
} from '../src/components/win7/apps/calculator.ts';

const standard = (...keys) => keys.reduce(standardStep, standardInitial());
const program = (...actions) => actions.reduce(programmerStep, programmerInitial());
const input = (text) => ({ type: 'input', text });
const operation = (operator) => ({ type: 'operation', operator });

test('standard four operations use visible sequential entry and preserve decimal editing', () => {
	assert.equal(standard('5', '+', '2', '=').entry, '7');
	assert.equal(standard('5', '-', '2', '=').entry, '3');
	assert.equal(standard('5', '*', '2', '=').entry, '10');
	assert.equal(standard('5', '/', '2', '=').entry, '2.5');
	assert.equal(standard('.', '1', '+', '.', '2', '=').entry, '0.3');
	assert.equal(standard('5', '9', 'backspace', 'sign').entry, '-5');
	assert.equal(standard('5', '+', 'sign', '2', '=').entry, '3');
	assert.equal(standard('5', '1', 'clear').entry, '0');
	assert.equal(standard('5', '+', '2', '*', '3', '=').entry, '21');
});

test('standard division by zero is explicit; the next digit starts a new calculation', () => {
	assert.equal(standard('1', '/', '0', '=').error, 'divide-zero');
	assert.equal(standard('1', '/', '0', '=', '7').entry, '7');
});

test('integer parsing enforces word widths and renders both signed and unsigned high bits', () => {
	assert.equal(parseWord('FFFFFFFF', 16, true), 0xffffffff);
	assert.equal(parseWord('4294967295', 10, false), 0xffffffff);
	assert.equal(parseWord('-2147483648', 10, true), 0x80000000);
	assert.equal(parseWord('37777777777', 8, false), 0xffffffff);
	assert.equal(parseWord('1'.repeat(32), 2, true), 0xffffffff);
	assert.equal(parseWord('4294967296', 10, false), null);
	assert.equal(parseWord('2147483648', 10, true), null);
	assert.equal(parseWord('-2147483649', 10, true), null);
	assert.equal(parseWord('-1', 10, false), null);
	assert.equal(parseWord('100000000', 16, true), null);
	assert.equal(parseWord('1012', 2, false), null);
	assert.equal(parseWord('18', 8, false), null);
	assert.deepEqual(wordFormats(0xffffffff, true), {
		hex: 'FFFFFFFF',
		dec: '-1',
		oct: '37777777777',
		bin: '1'.repeat(32),
	});
	assert.equal(wordFormats(0xffffffff, false).dec, '4294967295');
});

test('all bitwise operators normalize to a word; right shift respects signed mode', () => {
	assert.equal(bitwise(0xff, 'AND', 0xa5), 0xa5);
	assert.equal(bitwise(0xf0, 'OR', 0x0f), 0xff);
	assert.equal(bitwise(0xf0, 'XOR', 0xff), 0x0f);
	assert.equal(bitwise(0, 'NOT'), 0xffffffff);
	assert.equal(bitwise(1, '<<', 31), 0x80000000);
	assert.equal(bitwise(0x80000000, '<<', 1), 0);
	assert.equal(bitwise(0xffffffff, '>>', 1, true), 0xffffffff);
	assert.equal(bitwise(0xffffffff, '>>', 1, false), 0x7fffffff);
	for (const invalid of [-1, 32, 0x100000001, 1.5]) assert.equal(bitwise(1, '<<', invalid), null);
});

test('changing radix during a pending operation preserves the working operand', () => {
	const state = program(input('240'), operation('OR'), input('15'), { type: 'radix', radix: 16 }, { type: 'equals' });
	assert.equal(state.word, 0xff);
	assert.equal(state.radix, 16);
	assert.equal(state.operator, null);
});

test('invalid shift can be corrected without losing the pending bitwise operation', () => {
	const bad = program(input('1'), operation('<<'), input('32'), { type: 'equals' });
	assert.equal(bad.error, 'invalid-shift');
	assert.equal(programmerStep(programmerStep(bad, input('31')), { type: 'equals' }).word, 0x80000000);
	assert.equal(program(input('2147483648')).error, 'invalid-word');
});
