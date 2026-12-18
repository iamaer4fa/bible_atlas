import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const searchVersesSchema = z.object({
    q: z.string().min(1),
    translation: z.string().optional(),
    testament: z.enum(['OT', 'NT']).optional(),
    book: z.string().optional(),
    chapter: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).default(50),
    offset: z.coerce.number().int().nonnegative().default(0),
});
const verseParamsSchema = z.object({
    id: z.string().uuid(),
});
const chapterQuerySchema = z.object({
    translation: z.string().optional(),
});
export async function bibleRoutes(fastify) {
    // GET /api/translations
    fastify.get('/translations', async () => {
        const translations = await prisma.bibleTranslation.findMany({
            orderBy: { name: 'asc' },
        });
        return { data: translations };
    });
    // GET /api/translations/:id
    fastify.get('/translations/:id', async (request, reply) => {
        const { id } = request.params;
        const translation = await prisma.bibleTranslation.findUnique({ where: { id } });
        if (!translation) {
            return reply.code(404).send({ error: 'Translation not found' });
        }
        return { data: translation };
    });
    // GET /api/books
    fastify.get('/books', async (request) => {
        const { translation, testament } = request.query;
        const where = {};
        if (translation) {
            const trans = await prisma.bibleTranslation.findUnique({ where: { abbreviation: translation } });
            if (trans)
                where.translationId = trans.id;
        }
        if (testament)
            where.testament = testament;
        const books = await prisma.bibleBook.findMany({
            where,
            orderBy: { canonicalOrder: 'asc' },
            include: { translation: true },
        });
        return { data: books };
    });
    // GET /api/books/:id
    fastify.get('/books/:id', async (request, reply) => {
        const { id } = request.params;
        const book = await prisma.bibleBook.findUnique({
            where: { id },
            include: { translation: true },
        });
        if (!book) {
            return reply.code(404).send({ error: 'Book not found' });
        }
        return { data: book };
    });
    // GET /api/books/:id/chapters
    fastify.get('/books/:id/chapters', async (request, reply) => {
        const { id } = request.params;
        const book = await prisma.bibleBook.findUnique({ where: { id } });
        if (!book) {
            return reply.code(404).send({ error: 'Book not found' });
        }
        const chapters = Array.from({ length: book.chapterCount }, (_, i) => i + 1).map((num) => ({
            number: num,
            verseCount: 0, // Would need to query for actual count
        }));
        return { data: { book, chapters } };
    });
    // GET /api/books/:id/chapters/:chapter
    fastify.get('/books/:id/chapters/:chapter', async (request, reply) => {
        const { id, chapter } = request.params;
        const chapterNum = parseInt(chapter, 10);
        const { translation } = request.query;
        let translationId;
        if (translation) {
            const trans = await prisma.bibleTranslation.findUnique({ where: { abbreviation: translation } });
            translationId = trans?.id;
        }
        else {
            // Default to first available translation for this book
            const book = await prisma.bibleBook.findUnique({ where: { id } });
            translationId = book?.translationId;
        }
        if (!translationId) {
            return reply.code(404).send({ error: 'Translation not found' });
        }
        const verses = await prisma.bibleVerse.findMany({
            where: {
                translationId,
                bookId: id,
                chapterNumber: chapterNum,
            },
            orderBy: { verseNumber: 'asc' },
        });
        if (verses.length === 0) {
            return reply.code(404).send({ error: 'Chapter not found' });
        }
        // Get adjacent chapters for navigation
        const bookInfo = await prisma.bibleBook.findUnique({ where: { id } });
        return {
            data: {
                book: bookInfo,
                chapter: chapterNum,
                verses,
                navigation: {
                    prevChapter: chapterNum > 1 ? chapterNum - 1 : null,
                    nextChapter: chapterNum < (bookInfo?.chapterCount || 0) ? chapterNum + 1 : null,
                },
            },
        };
    });
    // GET /api/verses/:id
    fastify.get('/verses/:id', async (request, reply) => {
        const { id } = request.params;
        const { context = '3' } = request.query;
        const contextVerses = parseInt(context, 10);
        const verse = await prisma.bibleVerse.findUnique({
            where: { id },
            include: {
                book: { include: { translation: true } },
            },
        });
        if (!verse) {
            return reply.code(404).send({ error: 'Verse not found' });
        }
        // Get context verses
        const [before, after] = await Promise.all([
            prisma.bibleVerse.findMany({
                where: {
                    translationId: verse.translationId,
                    bookId: verse.bookId,
                    chapterNumber: verse.chapterNumber,
                    verseNumber: { lt: verse.verseNumber },
                },
                orderBy: { verseNumber: 'desc' },
                take: contextVerses,
            }),
            prisma.bibleVerse.findMany({
                where: {
                    translationId: verse.translationId,
                    bookId: verse.bookId,
                    chapterNumber: verse.chapterNumber,
                    verseNumber: { gt: verse.verseNumber },
                },
                orderBy: { verseNumber: 'asc' },
                take: contextVerses,
            }),
        ]);
        return {
            data: {
                verse,
                context: {
                    before: before.reverse(),
                    after,
                },
            },
        };
    });
    // GET /api/search/verses
    fastify.get('/search/verses', async (request) => {
        const query = searchVersesSchema.parse(request.query);
        const where = {
            text: { search: query.q },
        };
        if (query.translation) {
            const trans = await prisma.bibleTranslation.findUnique({ where: { abbreviation: query.translation } });
            if (trans)
                where.translationId = trans.id;
        }
        if (query.testament) {
            where.book = { testament: query.testament };
        }
        if (query.book) {
            where.book = { ...where.book, name: { contains: query.book, mode: 'insensitive' } };
        }
        if (query.chapter) {
            where.chapterNumber = query.chapter;
        }
        const [verses, total] = await Promise.all([
            prisma.bibleVerse.findMany({
                where,
                include: { book: { include: { translation: true } } },
                orderBy: [{ chapterNumber: 'asc' }, { verseNumber: 'asc' }],
                take: query.limit,
                skip: query.offset,
            }),
            prisma.bibleVerse.count({ where }),
        ]);
        return {
            data: verses,
            meta: {
                total,
                limit: query.limit,
                offset: query.offset,
                hasMore: query.offset + verses.length < total,
            },
        };
    });
}
//# sourceMappingURL=bible.js.map