import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const treeQuerySchema = z.object({
    root: z.string().uuid(),
    source: z.string().optional(),
    direction: z.enum(['ancestors', 'descendants', 'both']).default('descendants'),
    depth: z.coerce.number().int().positive().max(20).default(10),
    includeSpouses: z.coerce.boolean().default(true),
});
const pathQuerySchema = z.object({
    from: z.string().uuid(),
    to: z.string().uuid(),
    source: z.string().optional(),
});
const sourcesQuerySchema = z.object({
    characterId: z.string().uuid(),
});
export async function genealogyRoutes(fastify) {
    // GET /api/genealogy/sources
    fastify.get('/genealogy/sources', async (request) => {
        const { characterId } = sourcesQuerySchema.parse(request.query);
        const sources = await prisma.genealogyEdge.findMany({
            where: {
                OR: [{ parentId: characterId }, { childId: characterId }],
            },
            select: { sourceType: true },
            distinct: ['sourceType'],
        });
        const sourceDetails = await Promise.all(sources.map(async (s) => {
            const count = await prisma.genealogyEdge.count({
                where: {
                    sourceType: s.sourceType,
                    OR: [{ parentId: characterId }, { childId: characterId }],
                },
            });
            return { sourceType: s.sourceType, edgeCount: count };
        }));
        return { data: sourceDetails };
    });
    // GET /api/genealogy/tree
    fastify.get('/genealogy/tree', async (request) => {
        const query = treeQuerySchema.parse(request.query);
        const rootChar = await prisma.biblicalCharacter.findUnique({
            where: { id: query.root },
            select: { id: true, canonicalName: true, slug: true, characterCategory: true },
        });
        if (!rootChar) {
            return { data: { nodes: [], edges: [] } };
        }
        const sourceFilter = query.source ? { sourceType: query.source } : {};
        const nodes = new Map();
        const edges = [];
        // Add root
        nodes.set(rootChar.id, {
            id: rootChar.id,
            name: rootChar.canonicalName,
            slug: rootChar.slug,
            type: rootChar.characterCategory,
            generation: 0,
            root: true,
        });
        if (query.direction === 'ancestors' || query.direction === 'both') {
            // Get ancestors recursively
            const ancestors = await getAncestorsRecursive(query.root, query.depth, sourceFilter, nodes, edges);
        }
        if (query.direction === 'descendants' || query.direction === 'both') {
            // Get descendants recursively
            const descendants = await getDescendantsRecursive(query.root, query.depth, sourceFilter, nodes, edges, query.includeSpouses);
        }
        return {
            data: {
                root: rootChar,
                nodes: Array.from(nodes.values()),
                edges,
                stats: { nodeCount: nodes.size, edgeCount: edges.length },
            },
        };
    });
    // GET /api/genealogy/path
    fastify.get('/genealogy/path', async (request) => {
        const query = pathQuerySchema.parse(request.query);
        const [fromChar, toChar] = await Promise.all([
            prisma.biblicalCharacter.findUnique({ where: { id: query.from }, select: { id: true, canonicalName: true } }),
            prisma.biblicalCharacter.findUnique({ where: { id: query.to }, select: { id: true, canonicalName: true } }),
        ]);
        if (!fromChar || !toChar) {
            return { data: { found: false, path: null, message: 'One or both characters not found' } };
        }
        const sourceFilter = query.source ? { sourceType: query.source } : {};
        // Try to find path from 'from' to 'to' (ancestors of 'from' that include 'to')
        const path = await findLineagePath(query.from, query.to, sourceFilter);
        if (path) {
            return { data: { found: true, path, direction: 'ancestors' } };
        }
        // Try descendants path (from 'to' ancestors to 'from')
        const reversePath = await findLineagePath(query.to, query.from, sourceFilter);
        if (reversePath) {
            return { data: { found: true, path: reversePath, direction: 'descendants' } };
        }
        return { data: { found: false, path: null, message: 'No genealogical connection found in the specified source' } };
    });
}
async function getAncestorsRecursive(characterId, maxDepth, sourceFilter, nodes, edges, currentDepth = 1) {
    if (currentDepth > maxDepth)
        return;
    const parentEdges = await prisma.genealogyEdge.findMany({
        where: {
            childId: characterId,
            ...sourceFilter,
        },
        include: {
            parent: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
            verse: { include: { book: true } },
            spouse: { select: { id: true, canonicalName: true, slug: true } },
        },
    });
    for (const edge of parentEdges) {
        const parentId = edge.parent.id;
        edges.push({
            id: edge.id,
            source: parentId,
            target: characterId,
            type: 'parent',
            sourceType: edge.sourceType,
            generation: currentDepth,
            verseRef: edge.verse ? `${edge.verse.book.name} ${edge.verse.chapterNumber}:${edge.verse.verseNumber}` : null,
            spouse: edge.spouse ? { id: edge.spouse.id, name: edge.spouse.canonicalName } : null,
        });
        if (!nodes.has(parentId)) {
            nodes.set(parentId, {
                id: parentId,
                name: edge.parent.canonicalName,
                slug: edge.parent.slug,
                type: edge.parent.characterCategory,
                generation: -currentDepth,
            });
        }
        await getAncestorsRecursive(parentId, maxDepth, sourceFilter, nodes, edges, currentDepth + 1);
    }
}
async function getDescendantsRecursive(characterId, maxDepth, sourceFilter, nodes, edges, includeSpouses, currentDepth = 1) {
    if (currentDepth > maxDepth)
        return;
    const childEdges = await prisma.genealogyEdge.findMany({
        where: {
            parentId: characterId,
            ...sourceFilter,
        },
        include: {
            child: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
            verse: { include: { book: true } },
            spouse: { select: { id: true, canonicalName: true, slug: true } },
        },
    });
    for (const edge of childEdges) {
        const childId = edge.child.id;
        edges.push({
            id: edge.id,
            source: characterId,
            target: childId,
            type: 'child',
            sourceType: edge.sourceType,
            generation: currentDepth,
            verseRef: edge.verse ? `${edge.verse.book.name} ${edge.verse.chapterNumber}:${edge.verse.verseNumber}` : null,
            spouse: edge.spouse ? { id: edge.spouse.id, name: edge.spouse.canonicalName } : null,
        });
        if (!nodes.has(childId)) {
            nodes.set(childId, {
                id: childId,
                name: edge.child.canonicalName,
                slug: edge.child.slug,
                type: edge.child.characterCategory,
                generation: currentDepth,
            });
        }
        if (includeSpouses && edge.spouse && !nodes.has(edge.spouse.id)) {
            nodes.set(edge.spouse.id, {
                id: edge.spouse.id,
                name: edge.spouse.canonicalName,
                slug: edge.spouse.slug,
                type: 'spouse',
                generation: currentDepth - 0.5, // Visual hint for spouse positioning
            });
        }
        await getDescendantsRecursive(childId, maxDepth, sourceFilter, nodes, edges, includeSpouses, currentDepth + 1);
    }
}
async function findLineagePath(fromId, toId, sourceFilter) {
    // Get all ancestors of 'from' up to reasonable depth
    const ancestors = await getAllAncestors(fromId, sourceFilter, 100);
    // Check if 'to' is in the ancestor chain
    const targetAncestor = ancestors.find(a => a.id === toId);
    if (!targetAncestor)
        return null;
    // Reconstruct path from 'from' to 'to'
    const path = [];
    let currentId = fromId;
    let currentDepth = 0;
    while (currentId !== toId && currentDepth < 100) {
        const edge = await prisma.genealogyEdge.findFirst({
            where: {
                childId: currentId,
                ...sourceFilter,
            },
            include: {
                parent: { select: { id: true, canonicalName: true, slug: true } },
                verse: { include: { book: true } },
            },
            orderBy: { generationNumber: 'asc' },
        });
        if (!edge)
            break;
        path.push({
            generation: currentDepth + 1,
            parent: edge.parent,
            verseRef: edge.verse ? `${edge.verse.book.name} ${edge.verse.chapterNumber}:${edge.verse.verseNumber}` : null,
        });
        currentId = edge.parent.id;
        currentDepth++;
    }
    return path.length > 0 ? path : null;
}
async function getAllAncestors(characterId, sourceFilter, maxDepth) {
    const result = [];
    let currentId = characterId;
    let depth = 0;
    while (depth < maxDepth) {
        const edge = await prisma.genealogyEdge.findFirst({
            where: {
                childId: currentId,
                ...sourceFilter,
            },
            include: {
                parent: { select: { id: true, canonicalName: true, slug: true } },
                verse: { include: { book: true } },
            },
        });
        if (!edge)
            break;
        result.push({
            id: edge.parent.id,
            name: edge.parent.canonicalName,
            slug: edge.parent.slug,
            depth: depth + 1,
            verseRef: edge.verse ? `${edge.verse.book.name} ${edge.verse.chapterNumber}:${edge.verse.verseNumber}` : null,
        });
        currentId = edge.parent.id;
        depth++;
    }
    return result;
}
//# sourceMappingURL=genealogy.js.map