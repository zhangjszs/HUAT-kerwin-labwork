import type { APIRoute } from 'astro';
import { buildLabworkManifest } from '../../lib/labwork-manifest';
import { buildKnowledgeGraph } from '../../lib/knowledge-graph.mjs';
import { coreExperiments } from '../../components/win7/apps/sandbox/core408.mjs';

export const GET: APIRoute = async () =>
	new Response(JSON.stringify(buildKnowledgeGraph(await buildLabworkManifest(), coreExperiments)), {
		headers: { 'Content-Type': 'application/json; charset=utf-8' },
	});
