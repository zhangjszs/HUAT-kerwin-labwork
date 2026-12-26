import type { ExperimentRun } from './experiment-runtime.mjs';
export type CoreExperiment = {
	id: string;
	course: 'data-structures' | 'computer-organization' | 'operating-system' | 'computer-network';
	zh: string;
	en: string;
	defaults: Record<string, unknown>;
	example?: { zh: string; en: string; hintZh: string; hintEn: string; input: Record<string, unknown> };
	anchor: string;
};
export const coreExperiments: readonly CoreExperiment[];
export function runCoreExperiment(
	id: string,
	input: unknown
): ExperimentRun<unknown, Record<string, unknown>, Record<string, unknown>>;
