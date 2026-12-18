import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const graphQuerySchema = z.object({
    center: z.string().uuid(),
    depth: z.coerce.number().int().positive().max(5).default(2),
    types: z.string().optional(), // comma-separated relationship types
    limit: z.coerce.number().int().positive().max(500).default(200),
});
export async function relationshipRoutes(fastify) {
    // GET /api/relationships/graph
    fastify.get('/relationships/graph', async (request) => {
        const query = graphQuerySchema.parse(request.query);
        const centerChar = await prisma.biblicalCharacter.findUnique({
            where: { id: query.center },
            select: { id: true, canonicalName: true, slug: true, characterCategory: true },
        });
        if (!centerChar) {
            return { data: { nodes: [], edges: [] } };
        }
        const typeFilter = query.types ? query.types.split(',') : null;
        // BFS to find connected nodes up to depth
        const visited = new Set([query.center]);
        const nodes = new Map();
        const edges = [];
        // Add center node
        nodes.set(centerChar.id, {
            id: centerChar.id,
            label: centerChar.canonicalName,
            type: centerChar.characterCategory,
            slug: centerChar.slug,
            central: true,
        });
        let currentLevel = [query.center];
        for (let d = 0; d < query.depth; d++) {
            const nextLevel = [];
            const whereClause = typeFilter
                ? { relationshipType: { in: typeFilter } }
                : {};
            for (const nodeId of currentLevel) {
                // Outgoing relationships
                const outgoing = await prisma.characterRelationship.findMany({
                    where: {
                        sourceCharacterId: nodeId,
                        evidenceStatus: 'verified',
                        ...whereClause,
                    },
                    include: {
                        targetCharacter: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
                        evidences: { include: { verse: { include: { book: true } } }, take: 1 },
                    },
                    take: Math.ceil(query.limit / (d + 1)),
                });
                // Incoming relationships
                const incoming = await prisma.characterRelationship.findMany({
                    where: {
                        targetCharacterId: nodeId,
                        evidenceStatus: 'verified',
                        ...whereClause,
                    },
                    include: {
                        sourceCharacter: { select: { id: true, canonicalName: true, slug: true, characterCategory: true } },
                        evidences: { include: { verse: { include: { book: true } } }, take: 1 },
                    },
                    take: Math.ceil(query.limit / (d + 1)),
                });
                for (const rel of outgoing) {
                    const targetId = rel.targetCharacter.id;
                    edges.push({
                        id: rel.id,
                        source: nodeId,
                        target: targetId,
                        type: rel.relationshipType,
                        direction: 'outgoing',
                        evidence: rel.evidences[0]?.verse ? {
                            ref: `${rel.evidences[0].verse.book.name} ${rel.evidences[0].verse.chapterNumber}:${rel.evidences[0].verse.verseNumber}`,
                            text: rel.evidences[0].verse.text.substring(0, 200),
                        } : null,
                    });
                    if (!visited.has(targetId)) {
                        visited.add(targetId);
                        nodes.set(targetId, {
                            id: targetId,
                            label: rel.targetCharacter.canonicalName,
                            type: rel.targetCharacter.characterCategory,
                            slug: rel.targetCharacter.slug,
                        });
                        nextLevel.push(targetId);
                    }
                }
                for (const rel of incoming) {
                    const sourceId = rel.sourceCharacter.id;
                    edges.push({
                        id: rel.id,
                        source: sourceId,
                        target: nodeId,
                        type: rel.relationshipType,
                        direction: 'incoming',
                        evidence: rel.evidences[0]?.verse ? {
                            ref: `${rel.evidences[0].verse.book.name} ${rel.evidences[0].verse.chapterNumber}:${rel.evidences[0].verse.verseNumber}`,
                            text: rel.evidences[0].verse.text.substring(0, 200),
                        } : null,
                    });
                    if (!visited.has(sourceId)) {
                        visited.add(sourceId);
                        nodes.set(sourceId, {
                            id: sourceId,
                            label: rel.sourceCharacter.canonicalName,
                            type: rel.sourceCharacter.characterCategory,
                            slug: rel.sourceCharacter.slug,
                        });
                        nextLevel.push(sourceId);
                    }
                }
            }
            currentLevel = nextLevel;
            if (currentLevel.length === 0)
                break;
        }
        return {
            data: {
                center: centerChar,
                nodes: Array.from(nodes.values()),
                edges,
                stats: { nodeCount: nodes.size, edgeCount: edges.length, maxDepth: query.depth },
            },
        };
    });
}
//# sourceMappingURL=relationships.js.map