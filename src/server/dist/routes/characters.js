import { z } from 'zod';
import { PrismaClient, Prisma } from '@prisma/client';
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
    limit: z.coerce.number().int().positive().max(200).default(100),
    offset: z.coerce.number().int().nonnegative().default(0),
});
export async function characterRoutes(fastify) {
    // GET /api/characters
    fastify.get('/characters', async (request) => {
        const query = characterQuerySchema.parse(request.query);
        const where = {};
        if (query.q) {
            where.OR = [
                { canonicalName: { contains: query.q, mode: 'insensitive' } },
                { description: { contains: query.q, mode: 'insensitive' } },
                { aliases: { some: { alias: { contains: query.q, mode: 'insensitive' } } } },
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
                    { aliases: { some: { alias: { contains: q, mode: 'insensitive' } } } },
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
        const character = await prisma.biblicalCharacter.findUnique({
            where: isUuid ? { id: identifier } : { slug: identifier },
            include: {
                aliases: true,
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
        if (!character) {
            return reply.code(404).send({ error: 'Character not found' });
        }
        return { data: character };
    });
    // GET /api/characters/:id/mentions
    fastify.get('/characters/:id/mentions', async (request, reply) => {
        const { id } = request.params;
        const query = mentionsQuerySchema.parse(request.query);
        const character = await prisma.biblicalCharacter.findUnique({ where: { id } });
        if (!character) {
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
        const { status = 'verified', type } = request.query;
        const character = await prisma.biblicalCharacter.findUnique({ where: { id } });
        if (!character) {
            return reply.code(404).send({ error: 'Character not found' });
        }
        const where = {
            OR: [{ sourceCharacterId: id }, { targetCharacterId: id }],
            evidenceStatus: status,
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
        if (!character) {
            return reply.code(404).send({ error: 'Character not found' });
        }
        const events = await prisma.eventParticipant.findMany({
            where: { characterId: id },
            include: {
                event: {
                    include: {
                        locations: { include: { location: true } },
                        participants: { include: { character: { select: { id: true, canonicalName: true, slug: true } } } },
                    },
                },
            },
            orderBy: { event: { chronologyStart: 'asc' } },
        });
        return { data: events.map((ep) => ep.event) };
    });
    // GET /api/characters/:id/genealogy
    fastify.get('/characters/:id/genealogy', async (request, reply) => {
        const { id } = request.params;
        const { source, direction = 'descendants', depth = '10' } = request.query;
        const character = await prisma.biblicalCharacter.findUnique({ where: { id } });
        if (!character) {
            return reply.code(404).send({ error: 'Character not found' });
        }
        const maxDepth = parseInt(depth, 10);
        const sourceFilter = source ? { sourceType: source } : {};
        if (direction === 'ancestors') {
            // Recursive query for ancestors
            const ancestors = await prisma.$queryRaw `
        WITH RECURSIVE ancestry AS (
          SELECT ge."parentId", ge."childId", ge."sourceType", ge."verseId", 1 as depth
          FROM "GenealogyEdge" ge
          WHERE ge."childId" = ${id}::uuid AND ${source ? Prisma.sql `ge."sourceType" = ${source}` : Prisma.sql `1=1`}
          
          UNION ALL
          
          SELECT ge."parentId", ge."childId", ge."sourceType", ge."verseId", a.depth + 1
          FROM "GenealogyEdge" ge
          JOIN ancestry a ON ge."childId" = a."parentId"
          WHERE a.depth < ${maxDepth} AND ${source ? Prisma.sql `ge."sourceType" = ${source}` : Prisma.sql `1=1`}
        )
        SELECT a.*, c."canonicalName" as parent_name, c.slug as parent_slug, c."characterCategory" as parent_category,
               v.text as verse_text, b.name as book_name, v."chapterNumber", v."verseNumber"
        FROM ancestry a
        JOIN "BiblicalCharacter" c ON a."parentId" = c.id
        JOIN "BibleVerse" v ON a."verseId" = v.id
        JOIN "BibleBook" b ON v."bookId" = b.id
        ORDER BY a.depth;
      `;
            return { data: { direction: 'ancestors', ancestors } };
        }
        else {
            // Recursive query for descendants
            const descendants = await prisma.$queryRaw `
        WITH RECURSIVE desc AS (
          SELECT ge."parentId", ge."childId", ge."spouseId", ge."sourceType", ge."verseId", 1 as depth
          FROM "GenealogyEdge" ge
          WHERE ge."parentId" = ${id}::uuid AND ${source ? Prisma.sql `ge."sourceType" = ${source}` : Prisma.sql `1=1`}
          
          UNION ALL
          
          SELECT ge."parentId", ge."childId", ge."spouseId", ge."sourceType", ge."verseId", d.depth + 1
          FROM "GenealogyEdge" ge
          JOIN desc d ON ge."parentId" = d."childId"
          WHERE d.depth < ${maxDepth} AND ${source ? Prisma.sql `ge."sourceType" = ${source}` : Prisma.sql `1=1`}
        )
        SELECT d.*, c."canonicalName" as child_name, c.slug as child_slug, c."characterCategory" as child_category,
               s."canonicalName" as spouse_name, s.slug as spouse_slug,
               v.text as verse_text, b.name as book_name, v."chapterNumber", v."verseNumber"
        FROM desc d
        JOIN "BiblicalCharacter" c ON d."childId" = c.id
        LEFT JOIN "BiblicalCharacter" s ON d."spouseId" = s.id
        JOIN "BibleVerse" v ON d."verseId" = v.id
        JOIN "BibleBook" b ON v."bookId" = b.id
        ORDER BY d.depth;
      `;
            return { data: { direction: 'descendants', descendants } };
        }
    });
}
//# sourceMappingURL=characters.js.map