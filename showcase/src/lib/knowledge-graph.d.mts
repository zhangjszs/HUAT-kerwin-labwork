import type { LabworkManifest } from './labwork-manifest';
import type { CoreExperiment } from '../components/win7/apps/sandbox/core408.mjs';
export type GraphKind = 'course' | 'archive' | 'concept' | 'simulation' | 'article' | 'engineering';
export type GraphNode = {
	id: string;
	kind: GraphKind;
	title: string;
	en: string;
	course: string;
	url: string;
	aliases: readonly string[];
	evidence?: string;
};
export type GraphEdge = { from: string; to: string; type: string; note: string };
export type KnowledgeGraph = { schemaVersion: 1; nodes: GraphNode[]; edges: GraphEdge[] };
export function buildKnowledgeGraph(
	manifest: Pick<LabworkManifest, 'projects' | 'articles'>,
	experiments: readonly CoreExperiment[]
): KnowledgeGraph;
export function validateKnowledgeGraph(graph: KnowledgeGraph): KnowledgeGraph;
export function graphNeighbors(
	graph: KnowledgeGraph,
	id: string
): { edge: GraphEdge; node: GraphNode; direction: 'in' | 'out' }[];
