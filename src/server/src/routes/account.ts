import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuthenticatedUser } from '../lib/authorization.js';
import { requireTrustedOrigin } from '../lib/csrf.js';
import { verifyPassword } from '../lib/password.js';
import { prisma } from '../lib/prisma.js';

const deleteAccountSchema = z.object({
  confirmation: z.literal('DELETE MY ACCOUNT'),
  password: z.string().min(1).max(128),
}).strict();

const updatePreferenceSchema = z.object({
  preferredTranslationId: z.string().uuid().optional(),
}).strict();

const passageExportSelect = {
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
  sourceTranslation: { select: { abbreviation: true, name: true } },
  sourceBibleBook: { select: { name: true, abbreviation: true } },
  chapterNumber: true,
  startVerseNumber: true,
  endVerseNumber: true,
};

export async function accountRoutes(fastify: FastifyInstance) {
  fastify.addHook('onRequest', async (_request, reply) => {
    reply
      .header('Cache-Control', 'private, no-store')
      .header('Pragma', 'no-cache')
      .header('Vary', 'Cookie');
  });

  fastify.get('/study/export', {
    preHandler: requireAuthenticatedUser(),
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    const userId = request.authUser?.id;
    if (!userId) return reply.code(401).send({ error: 'Authentication required' });

    reply
      .header('Cache-Control', 'private, no-store')
      .header('Pragma', 'no-cache')
      .header('Vary', 'Cookie')
      .header('Content-Disposition', 'attachment; filename="bible-atlas-study-export.json"');

    const snapshot = await prisma.$transaction(async (tx) => {
      const [user, notes, passages, highlights, bookmarks, notebooks, tags, progress] = await Promise.all([
        tx.user.findUnique({
          where: { id: userId },
          select: { id: true, name: true, email: true, createdAt: true },
        }),
        tx.studyNote.findMany({
          where: { userId },
          select: {
            id: true,
            title: true,
            content: true,
            createdAt: true,
            updatedAt: true,
            notebook: { select: { id: true, name: true } },
            tags: { select: { tag: { select: { id: true, name: true } } } },
            passages: { select: { passage: { select: passageExportSelect } } },
          },
          orderBy: { createdAt: 'asc' },
        }),
        tx.studyPassage.findMany({
          where: { userId },
          select: passageExportSelect,
          orderBy: { createdAt: 'asc' },
        }),
        tx.passageHighlight.findMany({
          where: { userId },
          select: {
            id: true,
            color: true,
            createdAt: true,
            updatedAt: true,
            passage: { select: passageExportSelect },
          },
          orderBy: { createdAt: 'asc' },
        }),
        tx.passageBookmark.findMany({
          where: { userId },
          select: {
            id: true,
            label: true,
            createdAt: true,
            passage: { select: passageExportSelect },
          },
          orderBy: { createdAt: 'asc' },
        }),
        tx.studyNotebook.findMany({
          where: { userId },
          select: { id: true, name: true, createdAt: true, updatedAt: true },
          orderBy: { createdAt: 'asc' },
        }),
        tx.studyTag.findMany({
          where: { userId },
          select: { id: true, name: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
        }),
        tx.readingProgress.findMany({
          where: { userId },
          select: {
            id: true,
            chapterNumber: true,
            lastVerseNumber: true,
            completedAt: true,
            updatedAt: true,
            sourceTranslation: { select: { abbreviation: true, name: true } },
            sourceBibleBook: { select: { name: true, abbreviation: true } },
          },
          orderBy: { updatedAt: 'asc' },
        }),
      ]);

      return {
        exportVersion: 1,
        exportedAt: new Date().toISOString(),
        account: user,
        notes,
        passages,
        highlights,
        bookmarks,
        notebooks,
        tags,
        readingProgress: progress,
      };
    });

    if (!snapshot.account) return reply.code(401).send({ error: 'Authentication required' });
    return reply.type('application/json; charset=utf-8').send(snapshot);
  });

  fastify.get('/user/preferences', {
    preHandler: requireAuthenticatedUser(),
    config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    const userId = request.authUser?.id;
    if (!userId) return reply.code(401).send({ error: 'Authentication required' });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        preferredTranslationId: true,
        preferredTranslation: { select: { id: true, abbreviation: true, name: true } },
      },
    });

    if (!user) return reply.code(404).send({ error: 'User not found' });
    return { data: user };
  });

  fastify.patch('/user/preferences', {
    preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    const userId = request.authUser?.id;
    if (!userId) return reply.code(401).send({ error: 'Authentication required' });

    const body = updatePreferenceSchema.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: 'Invalid preference data' });

    // If a translation id is provided, verify it exists
    if (body.data.preferredTranslationId) {
      const translation = await prisma.bibleTranslation.findUnique({
        where: { id: body.data.preferredTranslationId },
      });
      if (!translation) {
        return reply.code(400).send({ error: 'Translation not found' });
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        preferredTranslationId: body.data.preferredTranslationId,
      },
      select: {
        id: true,
        preferredTranslationId: true,
        preferredTranslation: { select: { id: true, abbreviation: true, name: true } },
      },
    });

    return { data: user };
  });

  fastify.delete('/auth/account', {
    preHandler: [requireAuthenticatedUser(), requireTrustedOrigin],
    config: { rateLimit: { max: 3, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    reply
      .header('Cache-Control', 'private, no-store')
      .header('Pragma', 'no-cache')
      .header('Vary', 'Cookie');
    const body = deleteAccountSchema.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: 'Confirm account deletion and provide your password' });

    const userId = request.authUser?.id;
    if (!userId) return reply.code(401).send({ error: 'Authentication required' });

    const credential = await prisma.account.findFirst({
      where: { userId, providerId: 'credential' },
      select: { password: true },
    });
    if (!credential?.password || !(await verifyPassword(credential.password, body.data.password))) {
      return reply.code(403).send({ error: 'Password verification failed' });
    }

    await prisma.user.delete({ where: { id: userId } });
    return reply.code(204).send();
  });
}
