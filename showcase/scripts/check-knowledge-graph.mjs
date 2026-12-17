import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateKnowledgeGraph, graphNeighbors } from '../src/lib/knowledge-graph.mjs';

const graph = JSON.parse(readFileSync(new URL('../dist/knowledge/graph.json', import.meta.url), 'utf8'));
validateKnowledgeGraph(graph);
const count = (kind) => graph.nodes.filter((n) => n.kind === kind).length;
assert.ok(count('course') >= 28);
assert.ok(count('archive') >= 127);
assert.ok(count('simulation') >= 23);
assert.ok(count('concept') >= 23);
assert.ok(count('article') >= 4);
assert.ok(count('engineering') >= 4);
const page = readFileSync(new URL('../dist/knowledge/index.html', import.meta.url), 'utf8');
for (const n of graph.nodes) {
	assert.ok(page.includes('id="' + n.id + '"'), n.id);
	if (n.kind === 'archive' || n.kind === 'course' || n.kind === 'article') {
		const [path, anchor] = n.url.split('#');
		const html = readFileSync(new URL('../dist' + path + 'index.html', import.meta.url), 'utf8');
		if (anchor) assert.ok(html.includes('id="' + anchor + '"'), n.url);
	}
	if (n.kind === 'simulation')
		assert.ok(
			graphNeighbors(graph, n.id).some((r) => r.node.kind === 'concept'),
			n.id
		);
}
assert.ok(graphNeighbors(graph, 'concept:page-replacement').some((r) => r.node.id === 'simulation:pages-408'));
assert.ok(
	graphNeighbors(graph, 'concept:page-replacement').some(
		(r) => r.node.id === 'concept:paging' && r.edge.type === 'prerequisite'
	)
);
const bad = structuredClone(graph);
bad.edges.push({ from: 'concept:page-replacement', to: 'concept:paging', type: 'prerequisite', note: '' });
assert.throws(() => validateKnowledgeGraph(bad), /cycle/);
const dangling = structuredClone(graph);
dangling.edges[0].to = 'missing';
assert.throws(() => validateKnowledgeGraph(dangling), /Invalid edge/);
console.log('Knowledge graph:', graph.nodes.length, 'nodes,', graph.edges.length, 'edges');

const duplicateNode = structuredClone(graph);
duplicateNode.nodes.push(duplicateNode.nodes[0]);
assert.throws(() => validateKnowledgeGraph(duplicateNode), /Duplicate node/);
const duplicateEdge = structuredClone(graph);
duplicateEdge.edges.push(duplicateEdge.edges[0]);
assert.throws(() => validateKnowledgeGraph(duplicateEdge), /Invalid edge/);
const wrongType = structuredClone(graph);
wrongType.edges.push({ from: 'course:operating-system', to: 'concept:paging', type: 'teaches', note: '' });
assert.throws(() => validateKnowledgeGraph(wrongType), /Invalid edge/);
const missingProof = structuredClone(graph);
missingProof.nodes.find((n) => n.id === 'engineering:ros2').evidence = '';
assert.throws(() => validateKnowledgeGraph(missingProof), /provenance/);
for (const node of graph.nodes.filter((n) => n.kind === 'course')) {
	const html = readFileSync(new URL('../dist' + node.url + 'index.html', import.meta.url), 'utf8');
	assert.ok(html.includes('/knowledge/#' + encodeURIComponent(node.id)), 'Missing reverse link: ' + node.id);
}
