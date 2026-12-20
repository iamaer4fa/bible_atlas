import { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { requireTrustedOrigin } from '../lib/csrf.js';
import { requireAuthenticatedUser } from '../lib/authorization.js';
import { resolvePassage } from '../lib/study-passage.js';
const prisma = new PrismaClient();
const passageSelectionSchema = z.object({
    startVerseId: z.string().uuid(),
    endVerseId: z.string().uuid().optional(),
}).strict();
const noteCreateSchema = z.object({
    title: z.string().trim().max(200).nullable().optional(),
    content: z.string().min(1).max(50_000).refine((value) => value.trim().length > 0),
    notebookId: z.string().uuid().nullable().optional(),
    tagIds: z.array(z.string().uuid()).max(50).optional(),
    passages: z.array(passageSelectionSchema).max(20).optional(),
}).strict();
const noteUpdateSchema = z.object({
    title: z.string().trim().max(200).nullable().optional(),
    content: z.string().min(1).max(50_000).refine((value) => value.trim().length > 0).optional(),
    notebookId: z.string().uuid().nullable().optional(),
    tagIds: z.array(z.string().uuid()).max(50).optional(),
    passages: z.array(passageSelectionSchema).max(20).optional(),
}).strict().refine((value) => Object.keys(value).length > 0);
const highlightSchema = z.object({
    passage: passageSelectionSchema,
    color: z.enum(['yellow', 'green', 'blue', 'pink', 'purple']),
}).strict();
const bookmarkSchema = z.object({
    passage: passageSelectionSchema,
    label: z.string().trim().max(200).nullable().optional(),
}).strict();
const notebookSchema = z.object({ name: z.string().trim().min(1).max(100) }).strict();
const tagSchema = z.object({ name: z.string().trim().min(1).max(50) }).strict();
const progressSchema = z.object({
    bibleBookId: z.string().uuid(),
    chapterNumber: z.number().int().positive(),
    lastReadVerseId: z.string().uuid().nullable().optional(),
    completed: z.boolean().default(false),
}).strict();
const annotationQuerySchema = z.object({
    bibleBookId: z.string().uuid(),
    chapterNumber: z.coerce.number().int().positive(),
}).strict();
const notesQuerySchema = z.object({
    q: z.string().trim().max(100).optional(),
    notebookId: z.string().uuid().optional(),
}).strict();
const idParamsSchema = z.object({ id: z.string().uuid() }).strict();
const noteSelect = {
    id: true,
    title: true,
    content: true,
    createdAt: true,
    updatedAt: true,
    notebook: { select: { id: true, name: true } },
    tags: { select: { tag: { select: { id: true, name: true } } } },
    passages: {
        select: {
            passage: {
                select: {
                    id: true,
                    referenceLabel: true,
                    resolutionStatus: true,
                    canonProfileId: true,
                    canonicalBookId: true,
                    versificationSchemeId: true,
                    canonicalStartVerseId: true,
                    canonicalEndVerseId: true,
                    sourceTranslationId: true,
                    sourceBibleBookId: true,
                    sourceStartVerseId: true,
                    sourceEndVerseId: true,
                    chapterNumber: true,
                    startVerseNumber: true,
                    endVerseNumber: true,
                },
            },
        },
    },
};
class StudyApiError extends Error {
    statusCode;
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
    }
}
function currentUserId(request) {
    return request.authUser?.id ?? null;
}
function invalidBody(reply) {
    return reply.code(400).send({ error: 'Invalid request body' });
}
function mappingInput(mapping) {
    return {
        status: mapping.status,
        canonProfileId: mapping.canonProfileId,
        canonicalBookId: mapping.canonicalBookId,
        versificationSchemeId: mapping.versificationSchemeId,
        schemeCanonProfileId: mapping.versificationScheme.canonProfileId,
        canonicalBookBelongsToProfile: mapping.canonProfile.books.some((book) => book.canonicalBookId === mapping.canonicalBookId),
    };
}
async function findOrCreatePassage(tx, userId, selection) {
    const endVerseId = selection.endVerseId ?? selection.startVerseId;
    const endpoints = await tx.bibleVerse.findMany({
        where: { id: { in: [...new Set([selection.startVerseId, endVerseId])] } },
        include: {
            book: {
                include: {
                    passageMapping: {
                        include: {
                            canonProfile: { include: { books: { select: { canonicalBookId: true } } } },
                            versificationScheme: { select: { canonProfileId: true } },
                        },
                    },
                },
            },
        },
    });
    const start = endpoints.find((verse) => verse.id === selection.startVerseId);
    const end = endpoints.find((verse) => verse.id === endVerseId);
    if (!start || !end) {
        throw new StudyApiError(404, 'Passage verse not found');
    }
    if (start.bookId !== end.bookId ||
        start.translationId !== end.translationId ||
        start.chapterNumber !== end.chapterNumber ||
        start.book.translationId !== start.translationId ||
        end.book.translationId !== end.translationId) {
        throw new StudyApiError(400, 'A passage must stay within one chapter and translation');
    }
    if (start.verseNumber > end.verseNumber) {
        throw new StudyApiError(400, 'Passage start must come before its end');
    }
    const sourceVerses = await tx.bibleVerse.findMany({
        where: {
            translationId: start.translationId,
            bookId: start.bookId,
            chapterNumber: start.chapterNumber,
            verseNumber: { gte: start.verseNumber, lte: end.verseNumber },
        },
        orderBy: { verseNumber: 'asc' },
        include: {
            passageAlignments: {
                include: { canonicalVerse: true },
            },
        },
        take: 201,
    });
    if (sourceVerses.length > 200 ||
        sourceVerses[0]?.id !== start.id ||
        sourceVerses[sourceVerses.length - 1]?.id !== end.id) {
        throw new StudyApiError(400, 'Passage range is invalid or too large');
    }
    const bookMapping = start.book.passageMapping;
    const resolved = resolvePassage(bookMapping ? mappingInput(bookMapping) : null, sourceVerses.map((verse) => ({
        verseNumber: verse.verseNumber,
        alignments: verse.passageAlignments.map((alignment) => ({
            status: alignment.status,
            alignmentType: alignment.alignmentType,
            canonicalVerse: {
                id: alignment.canonicalVerse.id,
                canonProfileId: alignment.canonicalVerse.canonProfileId,
                canonicalBookId: alignment.canonicalVerse.canonicalBookId,
                chapterNumber: alignment.canonicalVerse.chapterNumber,
                verseNumber: alignment.canonicalVerse.verseNumber,
            },
        })),
    })));
    const abbreviation = start.book.abbreviation || start.book.name;
    const referenceLabel = `${abbreviation} ${start.chapterNumber}:${start.verseNumber}` +
        (end.verseNumber > start.verseNumber ? `-${end.verseNumber}` : '');
    const mappingConsistent = Boolean(bookMapping &&
        resolved.canonProfileId === bookMapping.canonProfileId &&
        resolved.canonicalBookId === bookMapping.canonicalBookId &&
        resolved.versificationSchemeId === bookMapping.versificationSchemeId);
    const mappingFields = mappingConsistent
        ? {
            canonProfileId: resolved.canonProfileId,
            canonicalBookId: resolved.canonicalBookId,
            versificationSchemeId: resolved.versificationSchemeId,
        }
        : {
            canonProfileId: null,
            canonicalBookId: null,
            versificationSchemeId: null,
        };
    return tx.studyPassage.upsert({
        where: {
            userId_sourceStartVerseId_sourceEndVerseId: {
                userId,
                sourceStartVerseId: start.id,
                sourceEndVerseId: end.id,
            },
        },
        create: {
            userId,
            ...mappingFields,
            canonicalStartVerseId: resolved.canonicalStartVerseId,
            canonicalEndVerseId: resolved.canonicalEndVerseId,
            sourceTranslationId: start.translationId,
            sourceBibleBookId: start.bookId,
            sourceStartVerseId: start.id,
            sourceEndVerseId: end.id,
            chapterNumber: start.chapterNumber,
            startVerseNumber: start.verseNumber,
            endVerseNumber: end.verseNumber,
            referenceLabel,
            resolutionStatus: resolved.status,
        },
        update: {
            ...mappingFields,
            canonicalStartVerseId: resolved.canonicalStartVerseId,
            canonicalEndVerseId: resolved.canonicalEndVerseId,
            referenceLabel,
            resolutionStatus: resolved.status,
        },
    });
}
async function ensureOwnedNotebook(tx, userId, notebookId) {
    if (!notebookId)
        return;
    const notebook = await tx.studyNotebook.findFirst({
        where: { id: notebookId, userId },
        select: { id: true },
    });
    if (!notebook) {
        throw new StudyApiError(404, 'Notebook not found');
    }
}
async function ensureOwnedTags(tx, userId, tagIds) {
    const uniqueTagIds = [...new Set(tagIds ?? [])];
    if (uniqueTagIds.length === 0)
        return uniqueTagIds;
    const count = await tx.studyTag.count({
        where: { userId, id: { in: uniqueTagIds } },
    });
    if (count !== uniqueTagIds.length) {
        throw new StudyApiError(404, 'One or more tags were not found');
    }
    return uniqueTagIds;
}
export async function studyRoutes(fastify) {
    fastify.addHook('onRequest', async (_request, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        reply.header('Pragma', 'no-cache');
    });
    fastify.setErrorHandler((error, request, reply) => {
        if (error instanceof StudyApiError) {
            return reply.code(error.statusCode).send({ error: error.message });
        }
        if (error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002') {
            return reply.code(409).send({ error: 'A record with that value already exists' });
        }
        request.log.error({
            errorName: error.name,
            errorCode: typeof error.code === 'string' ? error.code : undefined,
            route: request.routeOptions.url,
        }, 'Private study request failed');
        return reply.code(500).send({ error: 'Study request failed' });
    });
    fastify.get('/study/annotations', {
        preHandler: requireAuthenticatedUser(),
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const query = annotationQuerySchema.safeParse(request.query);
        if (!query.success)
            return reply.code(400).send({ error: 'Invalid query parameters' });
        const passages = await prisma.studyPassage.findMany({
            where: {
                userId,
                sourceBibleBookId: query.data.bibleBookId,
                chapterNumber: query.data.chapterNumber,
            },
            include: {
                highlights: {
                    where: { userId },
                    select: { id: true, color: true },
                },
                bookmarks: {
                    where: { userId },
                    select: { id: true, label: true },
                },
                notes: {
                    where: { userId },
                    select: {
                        note: { select: { id: true, title: true, content: true, updatedAt: true } },
                    },
                },
            },
            orderBy: { startVerseNumber: 'asc' },
        });
        return {
            data: passages.map((passage) => ({
                passage: {
                    id: passage.id,
                    referenceLabel: passage.referenceLabel,
                    resolutionStatus: passage.resolutionStatus,
                    canonProfileId: passage.canonProfileId,
                    canonicalBookId: passage.canonicalBookId,
                    versificationSchemeId: passage.versificationSchemeId,
                    canonicalStartVerseId: passage.canonicalStartVerseId,
                    canonicalEndVerseId: passage.canonicalEndVerseId,
                    sourceStartVerseId: passage.sourceStartVerseId,
                    sourceEndVerseId: passage.sourceEndVerseId,
                    chapterNumber: passage.chapterNumber,
                    startVerseNumber: passage.startVerseNumber,
                    endVerseNumber: passage.endVerseNumber,
                },
                highlights: passage.highlights,
                bookmarks: passage.bookmarks,
                notes: passage.notes.map(({ note }) => note),
            })),
        };
    });
    fastify.get('/study/notes', {
        preHandler: requireAuthenticatedUser(),
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const query = notesQuerySchema.safeParse(request.query);
        if (!query.success)
            return reply.code(400).send({ error: 'Invalid query parameters' });
        const notes = await prisma.studyNote.findMany({
            where: {
                userId,
                ...(query.data.notebookId ? { notebookId: query.data.notebookId } : {}),
                ...(query.data.q
                    ? {
                        OR: [
                            { title: { contains: query.data.q, mode: 'insensitive' } },
                            { content: { contains: query.data.q, mode: 'insensitive' } },
                        ],
                    }
                    : {}),
            },
            select: noteSelect,
            orderBy: { updatedAt: 'desc' },
            take: 100,
        });
        return { data: notes };
    });
    fastify.get('/study/notes/:id', {
        preHandler: requireAuthenticatedUser(),
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const params = idParamsSchema.safeParse(request.params);
        if (!params.success)
            return reply.code(400).send({ error: 'Invalid note identifier' });
        const note = await prisma.studyNote.findFirst({
            where: { id: params.data.id, userId },
            select: noteSelect,
        });
        if (!note)
            return reply.code(404).send({ error: 'Note not found' });
        return { data: note };
    });
    fastify.post('/study/notes', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const parsed = noteCreateSchema.safeParse(request.body);
        if (!parsed.success)
            return invalidBody(reply);
        const note = await prisma.$transaction(async (tx) => {
            await ensureOwnedNotebook(tx, userId, parsed.data.notebookId);
            const tagIds = await ensureOwnedTags(tx, userId, parsed.data.tagIds);
            const passages = await Promise.all((parsed.data.passages ?? []).map((passage) => findOrCreatePassage(tx, userId, passage)));
            const created = await tx.studyNote.create({
                data: {
                    userId,
                    title: parsed.data.title ?? null,
                    content: parsed.data.content,
                    notebookId: parsed.data.notebookId ?? null,
                },
                select: { id: true },
            });
            if (passages.length > 0) {
                await tx.studyNotePassage.createMany({
                    data: passages.map((passage) => ({
                        userId,
                        noteId: created.id,
                        passageId: passage.id,
                    })),
                    skipDuplicates: true,
                });
            }
            if (tagIds.length > 0) {
                await tx.studyNoteTag.createMany({
                    data: tagIds.map((tagId) => ({ userId, noteId: created.id, tagId })),
                });
            }
            return tx.studyNote.findFirst({
                where: { id: created.id, userId },
                select: noteSelect,
            });
        });
        return reply.code(201).send({ data: note });
    });
    fastify.patch('/study/notes/:id', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const params = idParamsSchema.safeParse(request.params);
        const parsed = noteUpdateSchema.safeParse(request.body);
        if (!params.success)
            return reply.code(400).send({ error: 'Invalid note identifier' });
        if (!parsed.success)
            return invalidBody(reply);
        const note = await prisma.$transaction(async (tx) => {
            const existing = await tx.studyNote.findFirst({
                where: { id: params.data.id, userId },
                select: { id: true },
            });
            if (!existing)
                return null;
            await ensureOwnedNotebook(tx, userId, parsed.data.notebookId);
            const tagIds = parsed.data.tagIds === undefined
                ? undefined
                : await ensureOwnedTags(tx, userId, parsed.data.tagIds);
            const passages = parsed.data.passages === undefined
                ? undefined
                : await Promise.all(parsed.data.passages.map((passage) => findOrCreatePassage(tx, userId, passage)));
            const updateResult = await tx.studyNote.updateMany({
                where: { id: params.data.id, userId },
                data: {
                    ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
                    ...(parsed.data.content !== undefined ? { content: parsed.data.content } : {}),
                    ...(parsed.data.notebookId !== undefined ? { notebookId: parsed.data.notebookId } : {}),
                },
            });
            if (updateResult.count === 0)
                return null;
            if (passages !== undefined) {
                await tx.studyNotePassage.deleteMany({ where: { noteId: params.data.id, userId } });
                if (passages.length > 0) {
                    await tx.studyNotePassage.createMany({
                        data: passages.map((passage) => ({
                            userId,
                            noteId: params.data.id,
                            passageId: passage.id,
                        })),
                        skipDuplicates: true,
                    });
                }
            }
            if (tagIds !== undefined) {
                await tx.studyNoteTag.deleteMany({ where: { noteId: params.data.id, userId } });
                if (tagIds.length > 0) {
                    await tx.studyNoteTag.createMany({
                        data: tagIds.map((tagId) => ({ userId, noteId: params.data.id, tagId })),
                    });
                }
            }
            return tx.studyNote.findFirst({
                where: { id: params.data.id, userId },
                select: noteSelect,
            });
        });
        if (!note)
            return reply.code(404).send({ error: 'Note not found' });
        return { data: note };
    });
    fastify.delete('/study/notes/:id', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const params = idParamsSchema.safeParse(request.params);
        if (!params.success)
            return reply.code(400).send({ error: 'Invalid note identifier' });
        const deleted = await prisma.studyNote.deleteMany({
            where: { id: params.data.id, userId },
        });
        if (deleted.count === 0)
            return reply.code(404).send({ error: 'Note not found' });
        return reply.code(204).send();
    });
    fastify.get('/study/highlights', {
        preHandler: requireAuthenticatedUser(),
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const highlights = await prisma.passageHighlight.findMany({
            where: { userId },
            select: {
                id: true,
                color: true,
                createdAt: true,
                updatedAt: true,
                passage: {
                    select: {
                        id: true,
                        referenceLabel: true,
                        resolutionStatus: true,
                        sourceBibleBookId: true,
                        sourceStartVerseId: true,
                        sourceEndVerseId: true,
                        chapterNumber: true,
                        startVerseNumber: true,
                        endVerseNumber: true,
                    },
                },
            },
            orderBy: { updatedAt: 'desc' },
            take: 200,
        });
        return { data: highlights };
    });
    fastify.post('/study/highlights', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const parsed = highlightSchema.safeParse(request.body);
        if (!parsed.success)
            return invalidBody(reply);
        const highlight = await prisma.$transaction(async (tx) => {
            const passage = await findOrCreatePassage(tx, userId, parsed.data.passage);
            return tx.passageHighlight.upsert({
                where: { userId_passageId: { userId, passageId: passage.id } },
                create: { userId, passageId: passage.id, color: parsed.data.color },
                update: { color: parsed.data.color },
                select: { id: true, passageId: true, color: true, createdAt: true, updatedAt: true },
            });
        });
        return reply.code(201).send({ data: highlight });
    });
    fastify.delete('/study/highlights/:id', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const params = idParamsSchema.safeParse(request.params);
        if (!params.success)
            return reply.code(400).send({ error: 'Invalid highlight identifier' });
        const deleted = await prisma.passageHighlight.deleteMany({
            where: { id: params.data.id, userId },
        });
        if (deleted.count === 0)
            return reply.code(404).send({ error: 'Highlight not found' });
        return reply.code(204).send();
    });
    fastify.get('/study/bookmarks', {
        preHandler: requireAuthenticatedUser(),
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const bookmarks = await prisma.passageBookmark.findMany({
            where: { userId },
            select: {
                id: true,
                label: true,
                createdAt: true,
                passage: {
                    select: {
                        id: true,
                        referenceLabel: true,
                        resolutionStatus: true,
                        sourceBibleBookId: true,
                        sourceStartVerseId: true,
                        sourceEndVerseId: true,
                        chapterNumber: true,
                        startVerseNumber: true,
                        endVerseNumber: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
        return { data: bookmarks };
    });
    fastify.post('/study/bookmarks', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const parsed = bookmarkSchema.safeParse(request.body);
        if (!parsed.success)
            return invalidBody(reply);
        const bookmark = await prisma.$transaction(async (tx) => {
            const passage = await findOrCreatePassage(tx, userId, parsed.data.passage);
            return tx.passageBookmark.upsert({
                where: { userId_passageId: { userId, passageId: passage.id } },
                create: {
                    userId,
                    passageId: passage.id,
                    label: parsed.data.label ?? null,
                },
                update: { label: parsed.data.label ?? null },
                select: { id: true, passageId: true, label: true, createdAt: true },
            });
        });
        return reply.code(201).send({ data: bookmark });
    });
    fastify.delete('/study/bookmarks/:id', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const params = idParamsSchema.safeParse(request.params);
        if (!params.success)
            return reply.code(400).send({ error: 'Invalid bookmark identifier' });
        const deleted = await prisma.passageBookmark.deleteMany({
            where: { id: params.data.id, userId },
        });
        if (deleted.count === 0)
            return reply.code(404).send({ error: 'Bookmark not found' });
        return reply.code(204).send();
    });
    fastify.get('/study/notebooks', {
        preHandler: requireAuthenticatedUser(),
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const notebooks = await prisma.studyNotebook.findMany({
            where: { userId },
            select: {
                id: true,
                name: true,
                createdAt: true,
                updatedAt: true,
                _count: { select: { notes: true } },
            },
            orderBy: { name: 'asc' },
        });
        return { data: notebooks };
    });
    fastify.post('/study/notebooks', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const parsed = notebookSchema.safeParse(request.body);
        if (!parsed.success)
            return invalidBody(reply);
        const notebook = await prisma.studyNotebook.create({
            data: { userId, name: parsed.data.name },
            select: { id: true, name: true, createdAt: true, updatedAt: true },
        });
        return reply.code(201).send({ data: notebook });
    });
    fastify.patch('/study/notebooks/:id', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const params = idParamsSchema.safeParse(request.params);
        const parsed = notebookSchema.safeParse(request.body);
        if (!params.success)
            return reply.code(400).send({ error: 'Invalid notebook identifier' });
        if (!parsed.success)
            return invalidBody(reply);
        const result = await prisma.studyNotebook.updateMany({
            where: { id: params.data.id, userId },
            data: { name: parsed.data.name },
        });
        if (result.count === 0)
            return reply.code(404).send({ error: 'Notebook not found' });
        const notebook = await prisma.studyNotebook.findFirst({
            where: { id: params.data.id, userId },
            select: { id: true, name: true, createdAt: true, updatedAt: true },
        });
        return { data: notebook };
    });
    fastify.delete('/study/notebooks/:id', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const params = idParamsSchema.safeParse(request.params);
        if (!params.success)
            return reply.code(400).send({ error: 'Invalid notebook identifier' });
        const deleted = await prisma.$transaction(async (tx) => {
            const notebook = await tx.studyNotebook.findFirst({
                where: { id: params.data.id, userId },
                select: { id: true },
            });
            if (!notebook)
                return false;
            await tx.studyNote.updateMany({
                where: { userId, notebookId: notebook.id },
                data: { notebookId: null },
            });
            await tx.studyNotebook.delete({ where: { id: notebook.id } });
            return true;
        });
        if (!deleted)
            return reply.code(404).send({ error: 'Notebook not found' });
        return reply.code(204).send();
    });
    fastify.get('/study/tags', {
        preHandler: requireAuthenticatedUser(),
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const tags = await prisma.studyTag.findMany({
            where: { userId },
            select: { id: true, name: true, createdAt: true },
            orderBy: { name: 'asc' },
        });
        return { data: tags };
    });
    fastify.post('/study/tags', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const parsed = tagSchema.safeParse(request.body);
        if (!parsed.success)
            return invalidBody(reply);
        const tag = await prisma.studyTag.create({
            data: { userId, name: parsed.data.name },
            select: { id: true, name: true, createdAt: true },
        });
        return reply.code(201).send({ data: tag });
    });
    fastify.delete('/study/tags/:id', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const params = idParamsSchema.safeParse(request.params);
        if (!params.success)
            return reply.code(400).send({ error: 'Invalid tag identifier' });
        const deleted = await prisma.studyTag.deleteMany({
            where: { id: params.data.id, userId },
        });
        if (deleted.count === 0)
            return reply.code(404).send({ error: 'Tag not found' });
        return reply.code(204).send();
    });
    fastify.get('/study/progress', {
        preHandler: requireAuthenticatedUser(),
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const progress = await prisma.readingProgress.findMany({
            where: { userId },
            select: {
                id: true,
                sourceTranslationId: true,
                sourceBibleBookId: true,
                lastReadVerseId: true,
                canonProfileId: true,
                canonicalBookId: true,
                versificationSchemeId: true,
                chapterNumber: true,
                lastVerseNumber: true,
                completedAt: true,
                updatedAt: true,
                sourceTranslation: { select: { id: true, abbreviation: true, name: true } },
                sourceBibleBook: { select: { id: true, name: true, abbreviation: true } },
            },
            orderBy: { updatedAt: 'desc' },
        });
        return { data: progress };
    });
    fastify.put('/study/progress', {
        preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    }, async (request, reply) => {
        const userId = currentUserId(request);
        if (!userId)
            return reply.code(401).send({ error: 'Authentication required' });
        const parsed = progressSchema.safeParse(request.body);
        if (!parsed.success)
            return invalidBody(reply);
        const book = await prisma.bibleBook.findUnique({
            where: { id: parsed.data.bibleBookId },
            include: {
                passageMapping: {
                    include: {
                        canonProfile: { include: { books: { select: { canonicalBookId: true } } } },
                        versificationScheme: { select: { canonProfileId: true } },
                    },
                },
            },
        });
        if (!book)
            return reply.code(404).send({ error: 'Bible book not found' });
        if (parsed.data.chapterNumber > book.chapterCount) {
            return reply.code(400).send({ error: 'Chapter is outside this book' });
        }
        const verse = parsed.data.lastReadVerseId
            ? await prisma.bibleVerse.findFirst({
                where: {
                    id: parsed.data.lastReadVerseId,
                    bookId: book.id,
                    translationId: book.translationId,
                    chapterNumber: parsed.data.chapterNumber,
                },
                select: { id: true, verseNumber: true },
            })
            : null;
        if (parsed.data.lastReadVerseId && !verse) {
            return reply.code(400).send({ error: 'Last-read verse does not belong to this chapter' });
        }
        const mapping = book.passageMapping;
        const mappingIsConsistent = Boolean(mapping &&
            mapping.status === 'VERIFIED' &&
            mapping.versificationScheme.canonProfileId === mapping.canonProfileId &&
            mapping.canonProfile.books.some((entry) => entry.canonicalBookId === mapping.canonicalBookId));
        const mappingFields = mappingIsConsistent && mapping
            ? {
                canonProfileId: mapping.canonProfileId,
                canonicalBookId: mapping.canonicalBookId,
                versificationSchemeId: mapping.versificationSchemeId,
            }
            : {
                canonProfileId: null,
                canonicalBookId: null,
                versificationSchemeId: null,
            };
        const progress = await prisma.readingProgress.upsert({
            where: {
                userId_sourceBibleBookId: {
                    userId,
                    sourceBibleBookId: book.id,
                },
            },
            create: {
                userId,
                sourceTranslationId: book.translationId,
                sourceBibleBookId: book.id,
                lastReadVerseId: verse?.id ?? null,
                chapterNumber: parsed.data.chapterNumber,
                lastVerseNumber: verse?.verseNumber ?? null,
                completedAt: parsed.data.completed ? new Date() : null,
                ...mappingFields,
            },
            update: {
                lastReadVerseId: verse?.id ?? null,
                chapterNumber: parsed.data.chapterNumber,
                lastVerseNumber: verse?.verseNumber ?? null,
                completedAt: parsed.data.completed ? new Date() : null,
                ...mappingFields,
            },
            select: {
                id: true,
                sourceTranslationId: true,
                sourceBibleBookId: true,
                lastReadVerseId: true,
                canonProfileId: true,
                canonicalBookId: true,
                versificationSchemeId: true,
                chapterNumber: true,
                lastVerseNumber: true,
                completedAt: true,
                updatedAt: true,
            },
        });
        return { data: progress };
    });
}
//# sourceMappingURL=study.js.map