import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
	calculatorBases,
	programmerInitial,
	programmerStep,
	standardInitial,
	standardStep,
	wordFormats,
	wordString,
	type ProgrammerAction,
	type StandardKey,
} from './calculator';
import styles from './calculator.css?inline';

const standardKeys = [
	'clear',
	'backspace',
	'sign',
	'/',
	'7',
	'8',
	'9',
	'*',
	'4',
	'5',
	'6',
	'-',
	'1',
	'2',
	'3',
	'+',
	'0',
	'.',
	'=',
] as const;
const wordDigits = ['7', '8', '9', 'A', 'B', 'C', '4', '5', '6', 'D', 'E', 'F', '1', '2', '3', '0'];
const operations = ['AND', 'OR', 'XOR', 'NOT', '<<', '>>'] as const;
const radices = { 16: 'HEX', 10: 'DEC', 8: 'OCT', 2: 'BIN' } as const;

export default function CalculatorApp({
	lang,
	play,
}: {
	lang: 'zh' | 'en';
	play?: (tone: 'click' | 'notify') => void;
}) {
	const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
	const [mode, setMode] = useState<'standard' | 'programmer'>('standard');
	const [standard, setStandard] = useState(standardInitial);
	const [programmer, setProgrammer] = useState(programmerInitial);
	const region = useRef<HTMLElement>(null);
	const display = useRef<HTMLOutputElement>(null);
	const formats = wordFormats(programmer.word, programmer.signed);

	useEffect(() => {
		// A window opened via its title controls should accept calculator keys immediately.
		const frame = region.current?.closest('.aero-window');
		if (document.activeElement?.closest('.aero-controls') && frame?.contains(document.activeElement))
			display.current?.focus();
	}, []);

	function applyStandard(key: StandardKey) {
		const next = standardStep(standard, key);
		setStandard(next);
		play?.(next.error ? 'notify' : 'click');
	}

	function applyProgrammer(action: ProgrammerAction, audible = true) {
		const next = programmerStep(programmer, action);
		setProgrammer(next);
		if (audible) play?.(next.error ? 'notify' : 'click');
	}

	function handleKeys(event: KeyboardEvent<HTMLElement>) {
		if (mode !== 'standard' || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
		const { key } = event;
		if (event.target instanceof HTMLButtonElement && (key === 'Enter' || key === ' ')) return;
		const mapped =
			key === 'Enter'
				? '='
				: key === 'Backspace'
					? 'backspace'
					: key === 'Delete'
						? 'clear'
						: key === 'F9'
							? 'sign'
							: key;
		if (!(standardKeys as readonly string[]).includes(mapped)) return;
		event.preventDefault();
		event.stopPropagation();
		applyStandard(mapped as StandardKey);
	}

	function standardLabel(key: StandardKey) {
		switch (key) {
			case 'clear':
				return ['C', t('清零', 'Clear')];
			case 'backspace':
				return ['⌫', t('退格', 'Backspace')];
			case 'sign':
				return ['±', t('切换正负号', 'Change sign')];
			case '/':
				return ['÷', t('除', 'Divide')];
			case '*':
				return ['×', t('乘', 'Multiply')];
			case '-':
				return ['−', t('减', 'Subtract')];
			case '+':
				return ['+', t('加', 'Add')];
			case '=':
				return ['=', t('等于', 'Equals')];
			case '.':
				return ['.', t('小数点', 'Decimal point')];
			default:
				return [key, key];
		}
	}

	const error =
		mode === 'standard'
			? standard.error === 'divide-zero'
				? t('除数不能为零', 'Cannot divide by zero')
				: standard.error === 'overflow'
					? t('超出可计算范围', 'Result out of range')
					: ''
			: programmer.error === 'invalid-shift'
				? t('移位量须为 0–31', 'Shift amount must be 0–31')
				: programmer.error === 'invalid-word'
					? t('请输入当前进制的 32 位整数', 'Enter a 32-bit integer in the selected base')
					: '';

	return (
		<section
			ref={region}
			className="aero-calculator"
			data-calc
			aria-label={t('计算器', 'Calculator')}
			onKeyDown={handleKeys}
		>
			<style>{styles}</style>
			<div className="calc-modes" role="group" aria-label={t('计算器模式', 'Calculator mode')}>
				<button
					type="button"
					data-calc-mode="standard"
					aria-pressed={mode === 'standard'}
					onClick={() => {
						setMode('standard');
						play?.('click');
					}}
				>
					{t('标准', 'Standard')}
				</button>
				<button
					type="button"
					data-calc-mode="programmer"
					aria-pressed={mode === 'programmer'}
					onClick={() => {
						setMode('programmer');
						play?.('click');
					}}
				>
					{t('程序员', 'Programmer')}
				</button>
			</div>
			{mode === 'standard' ? (
				<>
					<output
						className="calc-display"
						data-calc-display
						ref={display}
						tabIndex={0}
						aria-label={t('计算结果', 'Calculator display')}
						aria-live="polite"
					>
						<span>{standard.operator ?? ' '}</span>
						<strong>{error || standard.entry}</strong>
					</output>
					<div className="calc-keys" role="group" aria-label={t('标准按键', 'Standard keys')}>
						{standardKeys.map((key) => {
							const [glyph, label] = standardLabel(key);
							return (
								<button
									key={key}
									data-calc-key={key}
									type="button"
									aria-label={label}
									onClick={(event) => {
										applyStandard(key);
										if (event.detail > 0) display.current?.focus({ preventScroll: true });
									}}
								>
									{glyph}
								</button>
							);
						})}
					</div>
				</>
			) : (
				<>
					<div className="calc-radix" role="group" aria-label={t('输入进制', 'Input base')}>
						{calculatorBases.map((radix) => (
							<button
								key={radix}
								type="button"
								data-calc-base={radix}
								aria-pressed={programmer.radix === radix}
								onClick={() => applyProgrammer({ type: 'radix', radix })}
							>
								{radices[radix]}
							</button>
						))}
						<label>
							<input
								type="checkbox"
								data-calc-signed
								checked={programmer.signed}
								onChange={(event) => applyProgrammer({ type: 'signed', signed: event.currentTarget.checked })}
							/>
							{t('32 位有符号', 'Signed 32-bit')}
						</label>
					</div>
					<div className="calc-display">
						<span>{programmer.operator ?? ' '}</span>
						<label>
							{t('操作数', 'Operand')}
							<input
								type="text"
								data-calc-programmer-input
								maxLength={33}
								autoComplete="off"
								spellCheck={false}
								inputMode={programmer.radix === 16 ? 'text' : 'numeric'}
								value={programmer.entry ?? wordString(programmer.word, programmer.radix, programmer.signed)}
								onFocus={(event) => event.currentTarget.select()}
								onChange={(event) => applyProgrammer({ type: 'input', text: event.currentTarget.value }, false)}
								onKeyDown={(event) => {
									if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
									if (event.key === 'Enter' || event.key === '=') {
										event.preventDefault();
										applyProgrammer({ type: 'equals' });
									}
								}}
							/>
						</label>
					</div>
					<dl className="calc-bases" aria-label={t('同步进制转换', 'Live base conversions')}>
						{Object.entries(formats).map(([label, value]) => (
							<div key={label}>
								<dt>{label.toUpperCase()}</dt>
								<dd data-calc-readout={label}>{programmer.error === 'invalid-word' ? '—' : value}</dd>
							</div>
						))}
					</dl>
					<div className="calc-word-keys" role="group" aria-label={t('程序员按键', 'Programmer keys')}>
						{operations.map((operator) => (
							<button
								key={operator}
								type="button"
								data-calc-key={operator}
								onClick={() => applyProgrammer({ type: 'operation', operator })}
							>
								{operator}
							</button>
						))}
						{wordDigits.map((digit) => (
							<button
								key={digit}
								type="button"
								data-calc-key={digit}
								disabled={parseInt(digit, 16) >= programmer.radix}
								onClick={() => applyProgrammer({ type: 'digit', text: digit })}
							>
								{digit}
							</button>
						))}
						<button
							type="button"
							data-calc-key="clear"
							aria-label={t('清零', 'Clear')}
							onClick={() => applyProgrammer({ type: 'clear' })}
						>
							C
						</button>
						<button
							type="button"
							data-calc-key="backspace"
							aria-label={t('退格', 'Backspace')}
							onClick={() => applyProgrammer({ type: 'backspace' })}
						>
							⌫
						</button>
						<button
							type="button"
							data-calc-key="="
							aria-label={t('等于', 'Equals')}
							onClick={() => applyProgrammer({ type: 'equals' })}
						>
							=
						</button>
					</div>
				</>
			)}
			<p className="calc-note" role="status">
				{mode === 'programmer'
					? error ||
						t('按位运算保留低 32 位。移位量为 0–31。', 'Bitwise results keep the low 32 bits. Shift counts are 0–31.')
					: t('可用数字键、四则运算键、回车和退格。', 'Use digit and operator keys, Enter, or Backspace.')}
			</p>
		</section>
	);
}
