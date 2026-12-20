import { z } from 'zod';
import { requireAuthenticatedUser } from '../lib/authorization.js';
import { prisma } from '../lib/prisma.js';
import { requireTrustedOrigin } from '../lib/csrf.js';
const editorRoles = ['EDITOR', 'ADMIN'];
const mappingStatuses = ['PENDING', 'VERIFIED', 'REJECTED', 'DISPUTED', 'UNMAPPED'];
const mappingQuerySchema = z.object({
    translationId: z.string().uuid().optional(),
}).strict();
const mappingParamsSchema = z.object({ bibleBookId: z.string().uuid() }).strict();
const alignmentParamsSchema = z.object({ alignmentId: z.string().uuid() }).strict();
const verseAlignmentParamsSchema = z.object({ bibleVerseId: z.string().uuid() }).strict();
const versesQuerySchema = z.object({
    bibleBookId: z.string().uuid(),
    chapterNumber: z.coerce.number().int().positive(),
    canonicalChapterNumber: z.coerce.number().int().positive().optional(),
}).strict();
const bookMappingSchema = z.object({
    canonProfileId: z.string().trim().min(1).max(100),
    canonicalBookId: z.string().trim().min(1).max(100),
    versificationSchemeId: z.string().trim().min(1).max(100),
    status: z.enum(mappingStatuses),
    source: z.string().trim().max(1000).nullable().optional(),
    reviewNote: z.string().trim().max(4000).nullable().optional(),
}).strict().superRefine((mapping, context) => {
    if (mapping.status === 'VERIFIED' &&
        (!mapping.source || !mapping.reviewNote || mapping.reviewNote.length < 8)) {
        context.addIssue({
            code: 'custom',
            path: ['reviewNote'],
            message: 'A source and review explanation of at least 8 characters are required to verify a mapping',
        });
    }
});
const alignmentSchema = z.object({
    canonicalVerseId: z.string().uuid(),
    status: z.enum(mappingStatuses),
    alignmentType: z.enum(['EXACT', 'COMBINED', 'PARTIAL']),
    source: z.string().trim().max(1000).nullable().optional(),
    reviewNote: z.string().trim().max(4000).nullable().optional(),
}).strict().superRefine((alignment, context) => {
    if (alignment.status === 'VERIFIED' &&
        (!alignment.source || !alignment.reviewNote || alignment.reviewNote.length < 8)) {
        context.addIssue({
            code: 'custom',
            path: ['reviewNote'],
            message: 'A source and review explanation of at least 8 characters are required to verify an alignment',
        });
    }
});
function isAdmin(request) {
    return request.authUser?.role === 'ADMIN';
}
export async function passageMappingRoutes(fastify) {
    fastify.addHook('onRequest', async (_request, reply) => {
        reply
            .header('Cache-Control', 'private, no-store')
            .header('Pragma', 'no-cache')
            .header('Vary', 'Cookie');
    });
    fastify.get('/admin/passage-mappings', {
        preHandler: requireAuthenticatedUser(editorRoles),
    }, async (request, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        const query = mappingQuerySchema.safeParse(request.query);
        if (!query.success)
            return reply.code(400).send({ error: 'Invalid query parameters' });
        const [books, profiles] = await Promise.all([
            prisma.bibleBook.findMany({
                where: query.data.translationId ? { translationId: query.data.translationId } : undefined,
                select: {
                    id: true,
                    name: true,
                    abbreviation: true,
                    canonicalOrder: true,
                    chapterCount: true,
                    translation: { select: { id: true, name: true, abbreviation: true } },
                    passageMapping: {
                        include: {
                            canonProfile: { select: { id: true, name: true } },
                            canonicalBook: { select: { id: true, name: true } },
                            versificationScheme: { select: { id: true, name: true } },
                            reviewer: { select: { name: true } },
                        },
                    },
                },
                orderBy: [{ translation: { abbreviation: 'asc' } }, { canonicalOrder: 'asc' }],
            }),
            prisma.canonProfile.findMany({
                select: {
                    id: true,
                    name: true,
                    books: {
                        select: {
                            canonicalBook: { select: { id: true, name: true } },
                        },
                        orderBy: { canonicalOrder: 'asc' },
                    },
                    versificationSchemes: { select: { id: true, name: true } },
                },
                orderBy: { name: 'asc' },
            }),
        ]);
        return { data: books, references: { profiles } };
    });
    fastify.put('/admin/passage-mappings/:bibleBookId', {
        preHandler: [requireAuthenticatedUser(editorRoles), requireTrustedOrigin],
    }, async (request, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        const params = mappingParamsSchema.safeParse(request.params);
        const body = bookMappingSchema.safeParse(request.body);
        if (!params.success || !body.success) {
            return reply.code(400).send({ error: 'Invalid passage mapping' });
        }
        if (body.data.status === 'VERIFIED' && !isAdmin(request)) {
            return reply.code(403).send({ error: 'Only administrators may verify passage mappings' });
        }
        const [book, profileBook, scheme] = await Promise.all([
            prisma.bibleBook.findUnique({ where: { id: params.data.bibleBookId }, select: { id: true } }),
            prisma.canonProfileBook.findUnique({
                where: {
                    canonProfileId_canonicalBookId: {
                        canonProfileId: body.data.canonProfileId,
                        canonicalBookId: body.data.canonicalBookId,
                    },
                },
                select: { canonicalBookId: true },
            }),
            prisma.versificationScheme.findUnique({
                where: { id: body.data.versificationSchemeId },
                select: { id: true, canonProfileId: true },
            }),
        ]);
        if (!book)
            return reply.code(404).send({ error: 'Bible book not found' });
        if (!profileBook || scheme?.canonProfileId !== body.data.canonProfileId) {
            return reply.code(400).send({ error: 'Canonical book and versification scheme must belong to the selected canon profile' });
        }
        const reviewerId = body.data.status === 'PENDING' ? null : request.authUser?.id ?? null;
        const reviewedAt = reviewerId ? new Date() : null;
        const mapping = await prisma.bibleBookMapping.upsert({
            where: { bibleBookId: params.data.bibleBookId },
            create: {
                bibleBookId: params.data.bibleBookId,
                canonProfileId: body.data.canonProfileId,
                canonicalBookId: body.data.canonicalBookId,
                versificationSchemeId: body.data.versificationSchemeId,
                status: body.data.status,
                source: body.data.source ?? null,
                reviewNote: body.data.reviewNote ?? null,
                reviewedBy: reviewerId,
                reviewedAt,
            },
            update: {
                canonProfileId: body.data.canonProfileId,
                canonicalBookId: body.data.canonicalBookId,
                versificationSchemeId: body.data.versificationSchemeId,
                status: body.data.status,
                source: body.data.source ?? null,
                reviewNote: body.data.reviewNote ?? null,
                reviewedBy: reviewerId,
                reviewedAt,
            },
            include: {
                canonProfile: { select: { id: true, name: true } },
                canonicalBook: { select: { id: true, name: true } },
                versificationScheme: { select: { id: true, name: true } },
                reviewer: { select: { name: true } },
            },
        });
        return { data: mapping };
    });
    fastify.get('/admin/passage-mappings/verses', {
        preHandler: requireAuthenticatedUser(editorRoles),
    }, async (request, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        const query = versesQuerySchema.safeParse(request.query);
        if (!query.success)
            return reply.code(400).send({ error: 'Invalid query parameters' });
        const book = await prisma.bibleBook.findUnique({
            where: { id: query.data.bibleBookId },
            select: {
                id: true,
                passageMapping: {
                    select: {
                        id: true,
                        status: true,
                        canonProfileId: true,
                        canonicalBookId: true,
                    },
                },
            },
        });
        if (!book)
            return reply.code(404).send({ error: 'Bible book not found' });
        const [verses, canonicalChapters] = await Promise.all([
            prisma.bibleVerse.findMany({
                where: { bookId: book.id, chapterNumber: query.data.chapterNumber },
                select: {
                    id: true,
                    chapterNumber: true,
                    verseNumber: true,
                    passageAlignments: {
                        include: {
                            canonicalVerse: {
                                select: {
                                    id: true,
                                    chapterNumber: true,
                                    verseNumber: true,
                                },
                            },
                            reviewer: { select: { name: true } },
                        },
                        orderBy: { id: 'asc' },
                    },
                },
                orderBy: { verseNumber: 'asc' },
            }),
            book.passageMapping
                ? prisma.canonicalVerse.findMany({
                    where: {
                        canonProfileId: book.passageMapping.canonProfileId,
                        canonicalBookId: book.passageMapping.canonicalBookId,
                    },
                    distinct: ['chapterNumber'],
                    select: { chapterNumber: true },
                    orderBy: { chapterNumber: 'asc' },
                })
                : Promise.resolve([]),
        ]);
        const canonicalVerses = book.passageMapping && query.data.canonicalChapterNumber
            ? await prisma.canonicalVerse.findMany({
                where: {
                    canonProfileId: book.passageMapping.canonProfileId,
                    canonicalBookId: book.passageMapping.canonicalBookId,
                    chapterNumber: query.data.canonicalChapterNumber,
                },
                select: { id: true, chapterNumber: true, verseNumber: true },
                orderBy: { verseNumber: 'asc' },
            })
            : [];
        return {
            data: verses.map(({ passageAlignments, ...verse }) => ({
                ...verse,
                alignments: passageAlignments,
            })),
            bookMapping: book.passageMapping,
            canonicalChapters: canonicalChapters.map(({ chapterNumber }) => chapterNumber),
            canonicalVerses,
        };
    });
    fastify.put('/admin/passage-mappings/verses/:bibleVerseId', {
        preHandler: [requireAuthenticatedUser(editorRoles), requireTrustedOrigin],
    }, async (request, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        const params = verseAlignmentParamsSchema.safeParse(request.params);
        const body = alignmentSchema.safeParse(request.body);
        if (!params.success || !body.success) {
            return reply.code(400).send({ error: 'Invalid verse alignment' });
        }
        if (body.data.status === 'VERIFIED' && !isAdmin(request)) {
            return reply.code(403).send({ error: 'Only administrators may verify verse alignments' });
        }
        const [verse, canonicalVerse] = await Promise.all([
            prisma.bibleVerse.findUnique({
                where: { id: params.data.bibleVerseId },
                select: {
                    id: true,
                    book: {
                        select: {
                            passageMapping: {
                                select: {
                                    status: true,
                                    canonProfileId: true,
                                    canonicalBookId: true,
                                },
                            },
                        },
                    },
                },
            }),
            prisma.canonicalVerse.findUnique({
                where: { id: body.data.canonicalVerseId },
                select: { id: true, canonProfileId: true, canonicalBookId: true },
            }),
        ]);
        if (!verse || !canonicalVerse)
            return reply.code(404).send({ error: 'Source or canonical verse not found' });
        const mapping = verse.book.passageMapping;
        if (!mapping ||
            mapping.canonProfileId !== canonicalVerse.canonProfileId ||
            mapping.canonicalBookId !== canonicalVerse.canonicalBookId) {
            return reply.code(400).send({ error: 'Canonical verse does not belong to this Bible book mapping' });
        }
        if (body.data.status === 'VERIFIED' && mapping.status !== 'VERIFIED') {
            return reply.code(409).send({ error: 'Verify the Bible book mapping before verifying verse alignments' });
        }
        const reviewerId = body.data.status === 'PENDING' ? null : request.authUser?.id ?? null;
        const alignment = await prisma.bibleVerseAlignment.upsert({
            where: {
                bibleVerseId_canonicalVerseId: {
                    bibleVerseId: verse.id,
                    canonicalVerseId: canonicalVerse.id,
                },
            },
            create: {
                bibleVerseId: verse.id,
                canonicalVerseId: canonicalVerse.id,
                status: body.data.status,
                alignmentType: body.data.alignmentType,
                source: body.data.source ?? null,
                reviewNote: body.data.reviewNote ?? null,
                reviewedBy: reviewerId,
                reviewedAt: reviewerId ? new Date() : null,
            },
            update: {
                status: body.data.status,
                alignmentType: body.data.alignmentType,
                source: body.data.source ?? null,
                reviewNote: body.data.reviewNote ?? null,
                reviewedBy: reviewerId,
                reviewedAt: reviewerId ? new Date() : null,
            },
            include: {
                canonicalVerse: { select: { id: true, chapterNumber: true, verseNumber: true } },
            },
        });
        return { data: alignment };
    });
    fastify.put('/admin/passage-mappings/alignments/:alignmentId', {
        preHandler: [requireAuthenticatedUser(editorRoles), requireTrustedOrigin],
    }, async (request, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        const params = alignmentParamsSchema.safeParse(request.params);
        const body = alignmentSchema.safeParse(request.body);
        if (!params.success || !body.success) {
            return reply.code(400).send({ error: 'Invalid verse alignment' });
        }
        if (body.data.status === 'VERIFIED' && !isAdmin(request)) {
            return reply.code(403).send({ error: 'Only administrators may verify verse alignments' });
        }
        const alignment = await prisma.bibleVerseAlignment.findUnique({
            where: { id: params.data.alignmentId },
            select: {
                id: true,
                bibleVerse: {
                    select: {
                        book: {
                            select: {
                                passageMapping: {
                                    select: {
                                        status: true,
                                        canonProfileId: true,
                                        canonicalBookId: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        const canonicalVerse = await prisma.canonicalVerse.findUnique({
            where: { id: body.data.canonicalVerseId },
            select: { id: true, canonProfileId: true, canonicalBookId: true },
        });
        if (!alignment || !canonicalVerse) {
            return reply.code(404).send({ error: 'Verse alignment or canonical verse not found' });
        }
        const mapping = alignment.bibleVerse.book.passageMapping;
        if (!mapping ||
            mapping.canonProfileId !== canonicalVerse.canonProfileId ||
            mapping.canonicalBookId !== canonicalVerse.canonicalBookId) {
            return reply.code(400).send({ error: 'Canonical verse does not belong to this Bible book mapping' });
        }
        if (body.data.status === 'VERIFIED' && mapping.status !== 'VERIFIED') {
            return reply.code(409).send({ error: 'Verify the Bible book mapping before verifying verse alignments' });
        }
        const updated = await prisma.bibleVerseAlignment.update({
            where: { id: alignment.id },
            data: {
                canonicalVerseId: canonicalVerse.id,
                status: body.data.status,
                alignmentType: body.data.alignmentType,
                source: body.data.source ?? null,
                reviewNote: body.data.reviewNote ?? null,
                reviewedBy: body.data.status === 'PENDING' ? null : request.authUser?.id ?? null,
                reviewedAt: body.data.status === 'PENDING' ? null : new Date(),
            },
            include: {
                canonicalVerse: { select: { id: true, chapterNumber: true, verseNumber: true } },
            },
        });
        return { data: updated };
    });
}
//# sourceMappingURL=passage-mappings.js.map