import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const characterQuerySchema = z.object({
    q: z.string().optional(),
    category: z.enum(['human', 'divine', 'angelic', 'group', 'symbolic']).optional(),
    status: z.enum(['draft', 'verified', 'disputed', 'merged']).optional(),
    limit: z.coerce.number().int().positive().max(100).default(50),
    offset: z.coerce.number().int().nonnegative().default(0),
});
const characterParamsSchema = z.object({
    id: z.string().uuid(),
    slug: z.string().optional(),
});
const mentionsQuerySchema = z.object({
    type: z.enum(['explicit_name', 'verified_alias', 'contextual_reference', 'interpretive_allusion']).optional(),
    testament: z.enum(['OT', 'NT']).optional(),
    book: z.string().optional(),
    status: z.enum(['pending', 'approved', 'rejected', 'needs_review']).default('approved'),
    limit: z.coerce.number().int().positive().max(1000).default(100),
    offset: z.coerce.number().int().nonnegative().default(0),
});
const relationshipReviewStatuses = {
    pending: 'PENDING',
    verified: 'VERIFIED',
    rejected: 'REJECTED',
    disputed: 'DISPUTED',
};
export async function characterRoutes(fastify) {
    // GET /api/characters
    fastify.get('/characters', async (request) => {
        const query = characterQuerySchema.parse(request.query);
        const where = { dataStatus: { not: 'archived' } };
        if (query.q) {
            where.OR = [
                { canonicalName: { contains: query.q, mode: 'insensitive' } },
                { description: { contains: query.q, mode: 'insensitive' } },
                { aliases: { some: { alias: { contains: query.q, mode: 'insensitive' }, archivedAt: null } } },
            ];
        }
        if (query.category)
            where.characterCategory = query.category;
        if (query.status)
            where.dataStatus = query.status;
        const [characters, total] = await Promise.all([
            prisma.biblicalCharacter.findMany({
                where,
                orderBy: { canonicalName: 'asc' },
                take: query.limit,
                skip: query.offset,
                include: {
                    _count: { select: { mentions: true, sourceRelationships: true } },
                },
            }),
            prisma.biblicalCharacter.count({ where }),
        ]);
        return {
            data: characters,
            meta: { total, limit: query.limit, offset: query.offset, hasMore: query.offset + characters.length < total },
        };
    });
    // GET /api/characters/search
    fastify.get('/characters/search', async (request) => {
        const { q, limit = '10' } = request.query;
        if (!q || q.length < 1) {
            return { data: [] };
        }
        const characters = await prisma.biblicalCharacter.findMany({
            where: {
                OR: [
                    { canonicalName: { contains: q, mode: 'insensitive' } },
                    { aliases: { some: { alias: { contains: q, mode: 'insensitive' }, archivedAt: null } } },
                ],
                dataStatus: { in: ['verified', 'draft'] },
            },
            orderBy: { canonicalName: 'asc' },
            take: parseInt(limit, 10),
            select: {
                id: true,
                canonicalName: true,
                slug: true,
                description: true,
                characterCategory: true,
                dataStatus: true,
                _count: { select: { mentions: true } },
            },
        });
        return { data: characters };
    });
    // GET /api/characters/:id
    fastify.get('/characters/:identifier', async (request, reply) => {
        const { identifier } = request.params;
        // Try UUID first, then slug
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
        const character = await prisma.biblicalCharacter.findFirst({
            where: {
                ...(isUuid ? { id: identifier } : { slug: identifier }),
                dataStatus: { not: 'archived' },
            },
            include: {
                aliases: { where: { archivedAt: null } },
                primaryTranslation: true,
                _count: {
                    select: {
                        mentions: true,
                        sourceRelationships: true,
                        targetRelationships: true,
                        eventParticipants: true,
                        genealogyParent: true,
                        genealogyChild: true,
                    },
                },
            },
        });
        if (!character || character.dataStatus === 'archived') {
            return reply.code(404).send({ error: 'Character not found' });
        }
        return { data: character };
    });
    // GET /api/characters/:id/mentions
    fastify.get('/characters/:id/mentions', async (request, reply) => {
        const { id } = request.params;
        const query = mentionsQuerySchema.parse(request.query);
        const character = await prisma.biblicalCharacter.findUnique({ where: { id } });
        if (!character || character.dataStatus === 'archived') {
            return reply.code(404).send({ error: 'Character not found' });
        }
        const where = { characterId: id };
        if (query.type)
            where.mentionType = query.type;
        if (query.status)
            where.reviewStatus = query.status;
        if (query.testament || query.book) {
            where.verse = {};
            if (query.testament)
                where.verse.book = { testament: query.testament };
            if (query.book)
                where.verse.book = { ...where.verse.book, name: { contains: query.book, mode: 'insensitive' } };
        }
        const [mentions, total] = await Promise.all([
            prisma.characterMention.findMany({
                where,
                include: {
                    verse: {
                        include: { book: { include: { translation: true } } },
                    },
                },
                orderBy: [
                    { verse: { book: { canonicalOrder: 'asc' } } },
                    { verse: { chapterNumber: 'asc' } },
                    { verse: { verseNumber: 'asc' } },
                ],
                take: query.limit,
                skip: query.offset,
            }),
            prisma.characterMention.count({ where }),
        ]);
        return {
            data: mentions,
            meta: { total, limit: query.limit, offset: query.offset, hasMore: query.offset + mentions.length < total },
        };
    });
    // GET /api/characters/:id/relationships
    fastify.get('/characters/:id/relationships', async (request, reply) => {
        const { id } = request.params;
        const queryResult = z.object({
            status: z.enum(['pending', 'verified', 'rejected', 'disputed']).default('verified'),
            type: z.string().optional(),
        }).safeParse(request.query);
        if (!queryResult.success) {
            return reply.code(400).send({ error: 'Invalid relationship query', details: queryResult.error.flatten() });
        }
        const { status, type } = queryResult.data;
        const character = await prisma.biblicalCharacter.findUnique({ where: { id } });
        if (!character || character.dataStatus === 'archived') {
            return reply.code(404).send({ error: 'Character not found' });
        }
        const where = {
            OR: [{ sourceCharacterId: id }, { targetCharacterId: id }],
            reviewStatus: relationshipReviewStatuses[status],
            AND: [
                { sourceCharacter: { dataStatus: { not: 'archived' } } },
                { targetCharacter: { dataStatus: { not: 'archived' } } },
            ],
        };
        if (type)
            where.relationshipType = type;
        const relationships = await prisma.characterRelationship.findMany({
            where,
            include: {
                sourceCharacter: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
                targetCharacter: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
                evidences: {
                    include: { verse: { include: { book: true } } },
                },
            },
            orderBy: { confidence: 'desc' },
        });
        return { data: relationships };
    });
    // GET /api/characters/:id/events
    fastify.get('/characters/:id/events', async (request, reply) => {
        const { id } = request.params;
        const character = await prisma.biblicalCharacter.findUnique({ where: { id } });
        if (!character || character.dataStatus === 'archived') {
            return reply.code(404).send({ error: 'Character not found' });
        }
        const events = await prisma.eventParticipant.findMany({
            where: { characterId: id, archivedAt: null, event: { archivedAt: null } },
            include: {
                event: {
                    include: {
                        locations: { where: { archivedAt: null, location: { archivedAt: null } }, include: { location: true } },
                        participants: {
                            where: { archivedAt: null, character: { dataStatus: { not: 'archived' } } },
                            include: { character: { select: { id: true, canonicalName: true, slug: true } } },
                        },
                    },
                },
            },
            orderBy: { event: { chronologyStart: 'asc' } },
        });
        return {
            data: events.map((ep) => ({
                ...ep.event,
                role: ep.role,
                evidenceReference: ep.evidenceReference,
            })),
        };
    });
    // GET /api/characters/:id/genealogy
    fastify.get('/characters/:id/genealogy', async (request, reply) => {
        const { id } = request.params;
        const { source, direction = 'descendants', depth = '10' } = request.query;
        const character = await prisma.biblicalCharacter.findUnique({ where: { id } });
        if (!character || character.dataStatus === 'archived') {
            return reply.code(404).send({ error: 'Character not found' });
        }
        const maxDepth = parseInt(depth, 10);
        const sourceTypes = source
            ? [{ sourceType: source }]
            : await prisma.genealogyEdge.findMany({
                where: {
                    reviewStatus: 'VERIFIED',
                    OR: [{ parentId: id }, { childId: id }],
                },
                select: { sourceType: true },
                distinct: ['sourceType'],
                orderBy: { sourceType: 'asc' },
            });
        const selectedSource = sourceTypes[0]?.sourceType;
        if (direction === 'ancestors') {
            const ancestors = selectedSource
                ? await getAncestorsRecursivePrisma(id, maxDepth, selectedSource)
                : [];
            return { data: { direction: 'ancestors', sourceType: selectedSource ?? null, ancestors } };
        }
        else {
            const descendants = selectedSource
                ? await getDescendantsRecursivePrisma(id, maxDepth, selectedSource)
                : [];
            return { data: { direction: 'descendants', sourceType: selectedSource ?? null, descendants } };
        }
    });
}
// Prisma ORM-based recursive queries for genealogy
async function getAncestorsRecursivePrisma(characterId, maxDepth, source) {
    const result = [];
    const visitedNodes = new Set();
    const visitedEdges = new Set();
    async function traverse(currentId, depth) {
        if (depth > maxDepth || visitedNodes.has(currentId))
            return;
        visitedNodes.add(currentId);
        const parentEdges = await prisma.genealogyEdge.findMany({
            where: {
                childId: currentId,
                reviewStatus: 'VERIFIED',
                sourceType: source,
                parent: { dataStatus: { not: 'archived' } },
            },
            include: {
                parent: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
                verse: { include: { book: true } },
            },
            orderBy: [{ generationNumber: 'asc' }, { id: 'asc' }],
        });
        for (const edge of parentEdges) {
            if (visitedEdges.has(edge.id))
                continue;
            visitedEdges.add(edge.id);
            result.push({
                id: edge.parent.id,
                name: edge.parent.canonicalName,
                slug: edge.parent.slug,
                type: edge.parent.characterCategory,
                generation: -depth,
                verseRef: edge.verse ? `${edge.verse.book.name} ${edge.verse.chapterNumber}:${edge.verse.verseNumber}` : null,
            });
            await traverse(edge.parent.id, depth + 1);
        }
    }
    await traverse(characterId, 1);
    return result;
}
async function getDescendantsRecursivePrisma(characterId, maxDepth, source) {
    const result = [];
    const visited = new Set();
    async function traverse(currentId, currentDepth) {
        if (currentDepth > maxDepth)
            return;
        if (visited.has(currentId))
            return;
        visited.add(currentId);
        const childEdges = await prisma.genealogyEdge.findMany({
            where: {
                parentId: currentId,
                reviewStatus: 'VERIFIED',
                sourceType: source,
                child: { dataStatus: { not: 'archived' } },
            },
            include: {
                child: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
                verse: { include: { book: true } },
                spouse: { select: { id: true, canonicalName: true, slug: true } },
            },
        });
        for (const edge of childEdges) {
            result.push({
                id: edge.child.id,
                name: edge.child.canonicalName,
                slug: edge.child.slug,
                type: edge.child.characterCategory,
                generation: currentDepth,
                verseRef: edge.verse ? `${edge.verse.book.name} ${edge.verse.chapterNumber}:${edge.verse.verseNumber}` : null,
                spouse: edge.spouse ? { id: edge.spouse.id, name: edge.spouse.canonicalName } : null,
            });
            await traverse(edge.child.id, currentDepth + 1);
        }
    }
    await traverse(characterId, 1);
    return result;
}
//# sourceMappingURL=characters.js.map