import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { traverseRelationshipGraph } from '../lib/relationship-graph-traversal.js';

const prisma = new PrismaClient();

export const relationshipGraphQuerySchema = z.object({
  center: z.string().uuid(),
  depth: z.coerce.number().int().positive().max(5).default(1),
  types: z.string().optional(),
  limit: z.coerce.number().int().positive().max(500).default(200),
});

interface GraphNode {
  id: string;
  label: string;
  type: string;
  slug: string;
  central?: boolean;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  direction: 'incoming' | 'outgoing';
  evidence: { ref: string; text: string } | null;
}

export async function relationshipRoutes(fastify: FastifyInstance) {
  fastify.get('/relationships/graph', async (request, reply) => {
    const parsedQuery = relationshipGraphQuerySchema.safeParse(request.query);
    if (!parsedQuery.success) {
      return reply.code(400).send({ error: 'Invalid relationship graph query', details: parsedQuery.error.flatten() });
    }

    const query = parsedQuery.data;
    const centerCharacter = await prisma.biblicalCharacter.findFirst({
      where: { id: query.center, dataStatus: { not: 'archived' } },
      select: { id: true, canonicalName: true, slug: true, characterCategory: true },
    });

    if (!centerCharacter) {
      return reply.code(404).send({ error: 'Character not found' });
    }

    const relationshipTypes = query.types
      ?.split(',')
      .map((type) => type.trim())
      .filter(Boolean);
    const graph = await traverseRelationshipGraph(
      centerCharacter,
      query.depth,
      query.limit,
      async (nodeId) => prisma.characterRelationship.findMany({
        where: {
          reviewStatus: 'VERIFIED',
          ...(relationshipTypes?.length ? { relationshipType: { in: relationshipTypes } } : {}),
          OR: [{ sourceCharacterId: nodeId }, { targetCharacterId: nodeId }],
          AND: [
            { sourceCharacter: { dataStatus: { not: 'archived' } } },
            { targetCharacter: { dataStatus: { not: 'archived' } } },
          ],
        },
        include: {
          sourceCharacter: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
          targetCharacter: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
          evidences: {
            where: { reviewStatus: 'approved' },
            take: 1,
            include: { verse: { include: { book: true } } },
          },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: query.limit,
      }),
      (character, central): GraphNode => ({
        id: character.id,
        label: character.canonicalName,
        type: character.characterCategory,
        slug: character.slug,
        ...(central ? { central: true } : {}),
      }),
      (relationship, expandedCharacterId): GraphEdge => {
        const sourceId = relationship.sourceCharacter.id;
        const verse = relationship.evidences[0]?.verse;
        return {
          id: relationship.id,
          source: sourceId,
          target: relationship.targetCharacter.id,
          type: relationship.relationshipType,
          direction: sourceId === expandedCharacterId ? 'outgoing' : 'incoming',
          evidence: verse
            ? {
                ref: `${verse.book.name} ${verse.chapterNumber}:${verse.verseNumber}`,
                text: verse.text.slice(0, 200),
              }
            : null,
        };
      },
    );

    return {
      data: {
        center: centerCharacter,
        ...graph,
        stats: { nodeCount: graph.nodes.length, edgeCount: graph.edges.length, maxDepth: query.depth },
      },
    };
  });
}
