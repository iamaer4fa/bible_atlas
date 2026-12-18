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
const verseReferenceParamsSchema = z.object({
    bookSlug: z.string().min(1),
    chapter: z.coerce.number().int().positive(),
    verse: z.coerce.number().int().positive(),
});
const verseReferenceQuerySchema = z.object({
    translation: z.string().default('WEB'),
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
    // GET /api/books/by-slug/:slug - Get book by abbreviation or name slug
    fastify.get('/books/by-slug/:slug', async (request, reply) => {
        const { slug } = request.params;
        const { translation } = request.query;
        let translationId;
        if (translation) {
            const trans = await prisma.bibleTranslation.findUnique({ where: { abbreviation: translation } });
            translationId = trans?.id;
        }
        // Try to find by abbreviation first (case-insensitive), then by name slug
        const where = {
            OR: [
                { abbreviation: { equals: slug, mode: 'insensitive' } },
                { name: { equals: slug.replace(/-/g, ' '), mode: 'insensitive' } },
            ],
        };
        if (translationId) {
            where.translationId = translationId;
        }
        const book = await prisma.bibleBook.findFirst({
            where,
            include: { translation: true },
            orderBy: { canonicalOrder: 'asc' },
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
        // Get book info for navigation
        const bookInfo = await prisma.bibleBook.findUnique({ where: { id } });
        // Get previous and next book in the same translation
        const [prevBook, nextBook] = await Promise.all([
            prisma.bibleBook.findFirst({
                where: {
                    translationId: bookInfo?.translationId,
                    canonicalOrder: { lt: bookInfo?.canonicalOrder || 0 },
                },
                orderBy: { canonicalOrder: 'desc' },
                select: { id: true, name: true, abbreviation: true, chapterCount: true },
            }),
            prisma.bibleBook.findFirst({
                where: {
                    translationId: bookInfo?.translationId,
                    canonicalOrder: { gt: bookInfo?.canonicalOrder || 0 },
                },
                orderBy: { canonicalOrder: 'asc' },
                select: { id: true, name: true, abbreviation: true, chapterCount: true },
            }),
        ]);
        return {
            data: {
                book: bookInfo,
                chapter: chapterNum,
                verses,
                navigation: {
                    prevChapter: chapterNum > 1 ? chapterNum - 1 : null,
                    nextChapter: chapterNum < (bookInfo?.chapterCount || 0) ? chapterNum + 1 : null,
                    prevBook: prevBook ? { ...prevBook, slug: prevBook.abbreviation?.toLowerCase() || prevBook.name.toLowerCase().replace(/\s+/g, '-') } : null,
                    nextBook: nextBook ? { ...nextBook, slug: nextBook.abbreviation?.toLowerCase() || nextBook.name.toLowerCase().replace(/\s+/g, '-') } : null,
                },
            },
        };
    });
    // GET /api/verses/by-reference/:bookSlug/:chapter/:verse
    fastify.get('/verses/by-reference/:bookSlug/:chapter/:verse', async (request, reply) => {
        const { bookSlug, chapter, verse } = verseReferenceParamsSchema.parse(request.params);
        const { translation: abbreviation } = verseReferenceQuerySchema.parse(request.query);
        const translation = await prisma.bibleTranslation.findUnique({ where: { abbreviation } });
        if (!translation) {
            return reply.code(404).send({ error: 'Translation not found' });
        }
        const bookName = bookSlug.replace(/-/g, ' ').replace(/\./g, '');
        const book = await prisma.bibleBook.findFirst({
            where: {
                translationId: translation.id,
                OR: [
                    { name: { equals: bookName, mode: 'insensitive' } },
                    { abbreviation: { equals: bookName, mode: 'insensitive' } },
                ],
            },
        });
        if (!book) {
            return reply.code(404).send({ error: 'Book not found' });
        }
        const verseRecord = await prisma.bibleVerse.findUnique({
            where: {
                translationId_bookId_chapterNumber_verseNumber: {
                    translationId: translation.id,
                    bookId: book.id,
                    chapterNumber: chapter,
                    verseNumber: verse,
                },
            },
            include: { book: true },
        });
        if (!verseRecord) {
            return reply.code(404).send({ error: 'Verse not found' });
        }
        return { data: verseRecord };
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
        // Build WHERE conditions for raw query
        const conditions = [];
        const params = [];
        let paramIndex = 1;
        // Full-text search using tsvector
        conditions.push(`bv.search_vector @@ plainto_tsquery('english', $${paramIndex})`);
        params.push(query.q);
        paramIndex++;
        if (query.translation) {
            conditions.push(`bv.translation_id = (SELECT id FROM bible_translation WHERE abbreviation = $${paramIndex})`);
            params.push(query.translation);
            paramIndex++;
        }
        if (query.testament) {
            conditions.push(`bb.testament = $${paramIndex}`);
            params.push(query.testament);
            paramIndex++;
        }
        if (query.book) {
            conditions.push(`bb.name ILIKE $${paramIndex}`);
            params.push(`%${query.book}%`);
            paramIndex++;
        }
        if (query.chapter) {
            conditions.push(`bv.chapter_number = $${paramIndex}`);
            params.push(query.chapter);
            paramIndex++;
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        // Get total count
        const countQuery = `
      SELECT COUNT(*) as total
      FROM bible_verse bv
      JOIN bible_book bb ON bv.book_id = bb.id
      ${whereClause}
    `;
        const countResult = await prisma.$queryRawUnsafe(countQuery, ...params);
        const total = parseInt(countResult[0]?.total || '0', 10);
        // Get verses with book info (exclude search_vector which is Unsupported in Prisma)
        const versesQuery = `
      SELECT bv.id, bv.translation_id, bv.book_id, bv.chapter_number, bv.verse_number, bv.text, bv.formatted_html, bv.source_metadata, bv.created_at,
             bb.name as book_name, bb.testament, bt.abbreviation as translation_abbreviation
      FROM bible_verse bv
      JOIN bible_book bb ON bv.book_id = bb.id
      JOIN bible_translation bt ON bv.translation_id = bt.id
      ${whereClause}
      ORDER BY bv.chapter_number ASC, bv.verse_number ASC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
        params.push(query.limit, query.offset);
        const verses = await prisma.$queryRawUnsafe(versesQuery, ...params);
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