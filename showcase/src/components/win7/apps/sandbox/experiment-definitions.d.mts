import type { ExperimentDefinition, ExperimentRun } from './experiment-runtime.mjs';
export type Search = 'BFS' | 'DFS' | 'A*';
export type Scheduling = 'FCFS' | 'SJF' | 'RR';
export type Job = { id: string; arrival: number; burst: number };
export type Segment = { id: string; start: number; end: number };
export type MazeInput = { walls: number[]; method: Search };
export type MazeState = { current: number | null; explored: number[]; frontier: number[]; path: number[] };
export type MazeResult = { path: number[]; explored: number[] };
export type RedSettings = { rate: number; min: number; max: number; probability: number };
export type RedInput = RedSettings & { seed: number; steps: number };
export type RedState = {
	depth: number;
	avg: number;
	accepted: number;
	early: number;
	congestion: number;
	tail: number;
};
export type ScheduleInput = { method: Scheduling; quantum: number; jobs: Job[] };
export type ScheduleResult = { segments: Segment[]; time: number; waiting: number; turnaround: number };
export type ScheduleState = ScheduleResult & { ready: string[]; completed: number };
export const mazeWidth: number;
export const mazeSize: number;
export const defaultWalls: Set<number>;
export const capacity: number;
export const service: number;
export const initialQueue: RedState;
export const initialRed: RedSettings;
export const processes: Job[];
export function solveMaze(
	walls: ReadonlySet<number>,
	method: Search,
	emit?: (label: string, state: MazeState) => void
): { path: number[]; explored: Set<number> };
export function advanceRed(state: RedState, settings: RedSettings, random?: () => number): RedState;
export function schedule(
	method: Scheduling,
	quantum: number,
	jobs?: readonly Job[],
	emit?: (label: string, state: ScheduleState) => void
): ScheduleResult;
export const mazeDefinition: ExperimentDefinition<MazeInput, MazeState, MazeResult>;
export const redDefinition: ExperimentDefinition<RedInput, RedState, RedState>;
export const scheduleDefinition: ExperimentDefinition<ScheduleInput, ScheduleState, ScheduleResult>;
export function runMaze(input: MazeInput): ExperimentRun<MazeInput, MazeState, MazeResult>;
export function runRed(input: RedInput): ExperimentRun<RedInput, RedState, RedState>;
export function runSchedule(input: ScheduleInput): ExperimentRun<ScheduleInput, ScheduleState, ScheduleResult>;
export function parseJobs(text: string): Job[];
