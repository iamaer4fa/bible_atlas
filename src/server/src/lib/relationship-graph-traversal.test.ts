import { describe, expect, it } from 'vitest';
import { traverseRelationshipGraph } from './relationship-graph-traversal.js';

interface Character {
  id: string;
  name: string;
}

interface Relationship {
  id: string;
  sourceCharacter: Character;
  targetCharacter: Character;
}

const character = (id: string): Character => ({ id, name: id });
const relationship = (source: string, target: string): Relationship => ({
  id: `${source}-${target}`,
  sourceCharacter: character(source),
  targetCharacter: character(target),
});

describe('relationship graph traversal', () => {
  it('limits expansion to the requested depth and deduplicates edges fetched from both endpoints', async () => {
    const records = [
      relationship('a', 'b'),
      relationship('b', 'c'),
      relationship('c', 'd'),
    ];
    const fetch = async (id: string) =>
      records.filter(({ sourceCharacter, targetCharacter }) =>
        sourceCharacter.id === id || targetCharacter.id === id);

    const direct = await traverseRelationshipGraph(
      character('a'),
      1,
      20,
      fetch,
      (node, central) => ({ ...node, central }),
      (edge, expandedId) => ({
        id: edge.id,
        source: edge.sourceCharacter.id,
        target: edge.targetCharacter.id,
        direction: edge.sourceCharacter.id === expandedId ? 'outgoing' : 'incoming',
      }),
    );
    const expanded = await traverseRelationshipGraph(
      character('a'),
      2,
      20,
      fetch,
      (node, central) => ({ ...node, central }),
      (edge, expandedId) => ({
        id: edge.id,
        source: edge.sourceCharacter.id,
        target: edge.targetCharacter.id,
        direction: edge.sourceCharacter.id === expandedId ? 'outgoing' : 'incoming',
      }),
    );

    expect(direct.edges.map(({ id }) => id)).toEqual(['a-b']);
    expect(direct.nodes.map(({ id }) => id)).toEqual(['a', 'b']);
    expect(expanded.edges.map(({ id }) => id)).toEqual(['a-b', 'b-c']);
    expect(expanded.edges.filter(({ id }) => id === 'a-b')).toHaveLength(1);
    expect(expanded.edges[0]).toMatchObject({ source: 'a', target: 'b', direction: 'outgoing' });
  });

  it('honors the edge limit even when more nodes are reachable', async () => {
    const result = await traverseRelationshipGraph(
      character('a'),
      5,
      1,
      async (id) => [relationship(id, `${id}-child`)],
      (node, central) => ({ ...node, central }),
      (edge) => ({ id: edge.id }),
    );

    expect(result.edges).toHaveLength(1);
    expect(result.nodes.map(({ id }) => id)).toEqual(['a', 'a-child']);
  });
});
