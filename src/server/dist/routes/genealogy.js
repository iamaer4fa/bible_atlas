import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { traverseGenealogyTree } from '../lib/genealogy-traversal.js';
const prisma = new PrismaClient();
const treeQuerySchema = z.object({
    root: z.string().uuid(),
    source: z.string().optional(),
    direction: z.enum(['ancestors', 'descendants', 'both']).default('descendants'),
    depth: z.coerce.number().int().positive().max(20).default(10),
    status: z.enum(['verified', 'unverified', 'rejected', 'all']).default('verified'),
    includeSpouses: z.coerce.boolean().default(false),
});
const pathQuerySchema = z.object({
    from: z.string().uuid(),
    to: z.string().uuid(),
    source: z.string().optional(),
});
const sourcesQuerySchema = z.object({
    characterId: z.string().uuid(),
    status: z.enum(['verified', 'unverified', 'rejected', 'all']).default('verified'),
});
const reviewStatusByQuery = {
    verified: 'VERIFIED',
    rejected: 'REJECTED',
};
function genealogyReviewFilter(status) {
    if (status === 'all')
        return {};
    if (status === 'unverified')
        return { reviewStatus: { in: ['PENDING', 'DISPUTED'] } };
    return { reviewStatus: reviewStatusByQuery[status] };
}
export async function genealogyRoutes(fastify) {
    // GET /api/genealogy/sources
    fastify.get('/genealogy/sources', async (request) => {
        const { characterId, status } = sourcesQuerySchema.parse(request.query);
        const reviewFilter = genealogyReviewFilter(status);
        const sources = await prisma.genealogyEdge.findMany({
            where: {
                ...reviewFilter,
                OR: [{ parentId: characterId }, { childId: characterId }],
                parent: { dataStatus: { not: 'archived' } },
                child: { dataStatus: { not: 'archived' } },
            },
            select: { sourceType: true },
            distinct: ['sourceType'],
            orderBy: { sourceType: 'asc' },
        });
        const sourceDetails = await Promise.all(sources.map(async (s) => {
            const count = await prisma.genealogyEdge.count({
                where: {
                    ...reviewFilter,
                    sourceType: s.sourceType,
                    OR: [{ parentId: characterId }, { childId: characterId }],
                    parent: { dataStatus: { not: 'archived' } },
                    child: { dataStatus: { not: 'archived' } },
                },
            });
            return { sourceType: s.sourceType, edgeCount: count };
        }));
        return { data: sourceDetails };
    });
    // GET /api/genealogy/tree
    fastify.get('/genealogy/tree', async (request) => {
        const query = treeQuerySchema.parse(request.query);
        const rootChar = await prisma.biblicalCharacter.findFirst({
            where: { id: query.root, dataStatus: { not: 'archived' } },
            select: { id: true, canonicalName: true, slug: true, characterCategory: true },
        });
        if (!rootChar) {
            return { data: { nodes: [], edges: [] } };
        }
        const sourceFilter = {
            ...genealogyReviewFilter(query.status),
            ...(query.source ? { sourceType: query.source } : {}),
        };
        const sourceEdges = await prisma.genealogyEdge.findMany({
            where: {
                ...sourceFilter,
                parent: { dataStatus: { not: 'archived' } },
                child: { dataStatus: { not: 'archived' } },
            },
            include: {
                parent: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
                child: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
                verse: { include: { book: true } },
                spouse: { select: { id: true, canonicalName: true, slug: true } },
            },
            orderBy: [{ sourceType: 'asc' }, { generationNumber: 'asc' }, { id: 'asc' }],
        });
        const traversalEdges = sourceEdges.map((edge) => ({
            id: edge.id,
            parentId: edge.parentId,
            childId: edge.childId,
            sourceType: edge.sourceType,
            reviewStatus: edge.reviewStatus,
            verseRef: edge.verse
                ? `${edge.verse.book.name} ${edge.verse.chapterNumber}:${edge.verse.verseNumber}`
                : null,
            parent: {
                id: edge.parent.id,
                name: edge.parent.canonicalName,
                slug: edge.parent.slug,
                type: edge.parent.characterCategory,
            },
            child: {
                id: edge.child.id,
                name: edge.child.canonicalName,
                slug: edge.child.slug,
                type: edge.child.characterCategory,
            },
            spouse: edge.spouse
                ? { id: edge.spouse.id, name: edge.spouse.canonicalName, slug: edge.spouse.slug }
                : null,
        }));
        const tree = traverseGenealogyTree({
            id: rootChar.id,
            name: rootChar.canonicalName,
            slug: rootChar.slug,
            type: rootChar.characterCategory,
        }, traversalEdges, query.direction, query.depth, query.includeSpouses);
        return {
            data: {
                root: rootChar,
                ...tree,
                stats: { nodeCount: tree.nodes.length, edgeCount: tree.edges.length },
            },
        };
    });
    // GET /api/genealogy/path
    fastify.get('/genealogy/path', async (request) => {
        const query = pathQuerySchema.parse(request.query);
        const [fromChar, toChar] = await Promise.all([
            prisma.biblicalCharacter.findFirst({ where: { id: query.from, dataStatus: { not: 'archived' } }, select: { id: true, canonicalName: true } }),
            prisma.biblicalCharacter.findFirst({ where: { id: query.to, dataStatus: { not: 'archived' } }, select: { id: true, canonicalName: true } }),
        ]);
        if (!fromChar || !toChar) {
            return { data: { found: false, path: null, message: 'One or both characters not found' } };
        }
        const sources = query.source
            ? [{ sourceType: query.source }]
            : await prisma.genealogyEdge.findMany({
                where: {
                    reviewStatus: 'VERIFIED',
                    OR: [
                        { parentId: query.from },
                        { childId: query.from },
                        { parentId: query.to },
                        { childId: query.to },
                    ],
                    parent: { dataStatus: { not: 'archived' } },
                    child: { dataStatus: { not: 'archived' } },
                },
                select: { sourceType: true },
                distinct: ['sourceType'],
                orderBy: { sourceType: 'asc' },
            });
        for (const { sourceType } of sources) {
            const sourceFilter = {
                reviewStatus: 'VERIFIED',
                sourceType,
            };
            const path = await findLineagePath(query.from, query.to, sourceFilter);
            if (path) {
                return { data: { found: true, path, direction: 'ancestors', sourceType } };
            }
            const reversePath = await findLineagePath(query.to, query.from, sourceFilter);
            if (reversePath) {
                return { data: { found: true, path: reversePath, direction: 'descendants', sourceType } };
            }
        }
        return { data: { found: false, path: null, message: 'No genealogical connection found in the specified source' } };
    });
}
async function findLineagePath(fromId, toId, sourceFilter) {
    const maximumDepth = 100;
    const visited = new Set([fromId]);
    async function traverse(childId, depth, path) {
        if (childId === toId)
            return path;
        if (depth >= maximumDepth)
            return null;
        const parentEdges = await prisma.genealogyEdge.findMany({
            where: {
                childId,
                ...sourceFilter,
                parent: { dataStatus: { not: 'archived' } },
                child: { dataStatus: { not: 'archived' } },
            },
            include: {
                parent: { select: { id: true, canonicalName: true, slug: true } },
                verse: { include: { book: true } },
            },
            orderBy: [{ generationNumber: 'asc' }, { id: 'asc' }],
        });
        for (const edge of parentEdges) {
            if (visited.has(edge.parent.id))
                continue;
            visited.add(edge.parent.id);
            const result = await traverse(edge.parent.id, depth + 1, [
                ...path,
                {
                    generation: depth + 1,
                    parent: edge.parent,
                    verseRef: edge.verse
                        ? `${edge.verse.book.name} ${edge.verse.chapterNumber}:${edge.verse.verseNumber}`
                        : null,
                },
            ]);
            if (result)
                return result;
            visited.delete(edge.parent.id);
        }
        return null;
    }
    const path = await traverse(fromId, 0, []);
    return path?.length ? path : null;
}
//# sourceMappingURL=genealogy.js.map