import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const eventQuerySchema = z.object({
    testament: z.enum(['OT', 'NT']).optional(),
    limit: z.coerce.number().int().positive().max(100).default(50),
    offset: z.coerce.number().int().nonnegative().default(0),
});
const eventParamsSchema = z.object({
    id: z.string().uuid(),
});
export async function eventRoutes(fastify) {
    // GET /api/events
    fastify.get('/events', async (request) => {
        const query = eventQuerySchema.parse(request.query);
        const where = { archivedAt: null };
        // Events don't have testament directly, but we could filter by participant's testament
        // For now, return all
        const [events, total] = await Promise.all([
            prisma.biblicalEvent.findMany({
                where,
                include: {
                    participants: {
                        where: { archivedAt: null, character: { dataStatus: { not: 'archived' } } },
                        include: { character: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } } },
                    },
                    locations: { where: { archivedAt: null, location: { archivedAt: null } }, include: { location: true } },
                },
                orderBy: { chronologyStart: 'asc' },
                take: query.limit,
                skip: query.offset,
            }),
            prisma.biblicalEvent.count({ where }),
        ]);
        return {
            data: events,
            meta: { total, limit: query.limit, offset: query.offset, hasMore: query.offset + events.length < total },
        };
    });
    // GET /api/events/:id
    fastify.get('/events/:id', async (request, reply) => {
        const { id } = request.params;
        const event = await prisma.biblicalEvent.findFirst({
            where: { id, archivedAt: null },
            include: {
                participants: {
                    where: { archivedAt: null, character: { dataStatus: { not: 'archived' } } },
                    include: { character: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } } },
                },
                locations: { where: { archivedAt: null, location: { archivedAt: null } }, include: { location: true } },
            },
        });
        if (!event) {
            return reply.code(404).send({ error: 'Event not found' });
        }
        return { data: event };
    });
    // GET /api/events/:id/participants
    fastify.get('/events/:id/participants', async (request, reply) => {
        const { id } = request.params;
        const event = await prisma.biblicalEvent.findFirst({ where: { id, archivedAt: null } });
        if (!event) {
            return reply.code(404).send({ error: 'Event not found' });
        }
        const participants = await prisma.eventParticipant.findMany({
            where: { eventId: id, archivedAt: null, character: { dataStatus: { not: 'archived' } } },
            include: { character: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } } },
        });
        return { data: participants };
    });
}
//# sourceMappingURL=events.js.map