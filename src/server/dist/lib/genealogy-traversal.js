export function traverseGenealogyTree(root, sourceEdges, direction, maxDepth, includeSpouses = false) {
    const nodes = new Map([
        [root.id, { ...root, generation: 0, root: true }],
    ]);
    const edges = new Map();
    function traverseAncestors(characterId, depth, visited) {
        if (depth > maxDepth || visited.has(characterId))
            return;
        visited.add(characterId);
        for (const edge of sourceEdges.filter((candidate) => candidate.childId === characterId)) {
            if (!edges.has(edge.id)) {
                edges.set(edge.id, {
                    id: edge.id,
                    source: edge.parentId,
                    target: characterId,
                    type: 'parent',
                    sourceType: edge.sourceType,
                    generation: depth,
                    verseRef: edge.verseRef,
                    reviewStatus: edge.reviewStatus,
                    spouse: edge.spouse ? { id: edge.spouse.id, name: edge.spouse.name } : null,
                });
            }
            nodes.set(edge.parent.id, nodes.get(edge.parent.id) ?? { ...edge.parent, generation: -depth });
            if (!visited.has(edge.parentId)) {
                traverseAncestors(edge.parentId, depth + 1, visited);
            }
        }
    }
    function traverseDescendants(characterId, depth, visited) {
        if (depth > maxDepth || visited.has(characterId))
            return;
        visited.add(characterId);
        for (const edge of sourceEdges.filter((candidate) => candidate.parentId === characterId)) {
            if (!edges.has(edge.id)) {
                edges.set(edge.id, {
                    id: edge.id,
                    source: characterId,
                    target: edge.childId,
                    type: 'child',
                    sourceType: edge.sourceType,
                    generation: depth,
                    verseRef: edge.verseRef,
                    reviewStatus: edge.reviewStatus,
                    spouse: edge.spouse ? { id: edge.spouse.id, name: edge.spouse.name } : null,
                });
            }
            nodes.set(edge.child.id, nodes.get(edge.child.id) ?? { ...edge.child, generation: depth });
            if (includeSpouses && edge.spouse) {
                nodes.set(edge.spouse.id, nodes.get(edge.spouse.id) ?? {
                    id: edge.spouse.id,
                    name: edge.spouse.name,
                    slug: edge.spouse.slug,
                    type: 'spouse',
                    generation: depth - 0.5,
                });
            }
            if (!visited.has(edge.childId)) {
                traverseDescendants(edge.childId, depth + 1, visited);
            }
        }
    }
    if (direction === 'ancestors' || direction === 'both') {
        traverseAncestors(root.id, 1, new Set());
    }
    if (direction === 'descendants' || direction === 'both') {
        traverseDescendants(root.id, 1, new Set());
    }
    return { nodes: [...nodes.values()], edges: [...edges.values()] };
}
//# sourceMappingURL=genealogy-traversal.js.map