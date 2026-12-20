import { describe, expect, it } from 'vitest';
import {
  GenealogyCharacterNode,
  GenealogyTraversalEdge,
  traverseGenealogyTree,
} from './genealogy-traversal.js';

const character = (id: string): GenealogyCharacterNode => ({
  id,
  name: id,
  slug: id,
  type: 'person',
});

const edge = (id: string, parentId: string, childId: string): GenealogyTraversalEdge => ({
  id,
  parentId,
  childId,
  sourceType: 'test-source',
  reviewStatus: 'VERIFIED',
  verseRef: null,
  parent: character(parentId),
  child: character(childId),
  spouse: null,
});

describe('genealogy tree traversal', () => {
  it('preserves parent-to-child direction and enforces the requested depth', () => {
    const result = traverseGenealogyTree(
      character('root'),
      [
        edge('ancestor', 'parent', 'root'),
        edge('parent-ancestor', 'grandparent', 'parent'),
        edge('child', 'root', 'child'),
        edge('grandchild', 'child', 'grandchild'),
      ],
      'both',
      1,
    );

    expect(result.edges).toEqual([
      expect.objectContaining({ id: 'ancestor', source: 'parent', target: 'root', type: 'parent', generation: 1 }),
      expect.objectContaining({ id: 'child', source: 'root', target: 'child', type: 'child', generation: 1 }),
    ]);
    expect(result.nodes.map(({ id }) => id)).toEqual(['root', 'parent', 'child']);
  });

  it('stops cyclic ancestry and emits each relationship only once', () => {
    const cycle = edge('cycle', 'root', 'child');
    const result = traverseGenealogyTree(
      character('root'),
      [cycle, edge('return', 'child', 'root'), cycle],
      'descendants',
      10,
    );

    expect(result.edges.map(({ id }) => id)).toEqual(['cycle', 'return']);
    expect(result.nodes.map(({ id }) => id)).toEqual(['root', 'child']);
  });

  it('includes spouse nodes only when requested', () => {
    const childEdge = { ...edge('child', 'root', 'child'), spouse: { ...character('spouse'), name: 'Spouse' } };
    const withoutSpouses = traverseGenealogyTree(character('root'), [childEdge], 'descendants', 1);
    const withSpouses = traverseGenealogyTree(character('root'), [childEdge], 'descendants', 1, true);

    expect(withoutSpouses.nodes.map(({ id }) => id)).toEqual(['root', 'child']);
    expect(withSpouses.nodes.find(({ id }) => id === 'spouse')).toMatchObject({
      generation: 0.5,
      type: 'spouse',
    });
  });
});
