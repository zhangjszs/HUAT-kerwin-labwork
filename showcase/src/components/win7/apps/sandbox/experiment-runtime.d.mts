export type ExperimentFrame<S> = Readonly<{ step: number; label: string; state: S }>;
export type ExperimentRun<I, S, R> = Readonly<{
	schemaVersion: 1;
	experimentId: string;
	algorithmVersion: string;
	executionMode: 'browser-simulation';
	input: I;
	frames: readonly ExperimentFrame<S>[];
	result: R;
}>;
export type ExperimentDefinition<I, S, R> = {
	id: string;
	version: string;
	normalize: (raw: unknown) => I;
	execute: (input: I, emit: (label: string, state: S) => void) => R;
};
export function runExperiment<I, S, R>(
	definition: ExperimentDefinition<I, S, R>,
	rawInput: unknown
): ExperimentRun<I, S, R>;
export function serializeRun(run: ExperimentRun<unknown, unknown, unknown>): string;
export function replayCursor(
	cursor: number,
	count: number,
	action: 'first' | 'previous' | 'next' | 'last' | 'clamp'
): number;
export function seededRandom(seed: number): () => number;
