import { describe, expect, it } from 'vitest';
import {
  applyCuratedTheographicIdentityMappings,
  buildTheographicIdentityMap,
  buildTheographicParentAssertions,
  findParentAssertionCycles,
  mergeAssertionIdentityLinks,
  mapAssertionIdentities,
  parseCuratedTheographicIdentityMappings,
  parseTheographicPeople,
} from './theographic-reconciliation.js';

describe('Theographic relationship reconciliation', () => {
  it('preserves Peter’s father as the separate upstream Jonas identity', () => {
    const people = parseTheographicPeople([
      { id: 'prophet-jonah', fields: { name: 'Jonah', slug: 'jonah_1689' } },
      { id: 'peters-father', fields: { name: 'Jonas', slug: 'jonas_1687' } },
      { id: 'simon-peter', fields: { name: 'Simon', slug: 'peter_2745', father: ['peters-father'] } },
    ]);
    const [assertion] = buildTheographicParentAssertions(people);

    expect(assertion).toMatchObject({
      parentRecordId: 'peters-father',
      childRecordId: 'simon-peter',
      parentName: 'Jonas',
      childName: 'Simon',
      sourceFields: ['father'],
    });

    const mappings = parseCuratedTheographicIdentityMappings([
      { theographicId: 'prophet-jonah', bibleAtlasSlug: 'jonah', reason: 'Known prophet source record.' },
      { theographicId: 'simon-peter', bibleAtlasSlug: 'peter', reason: 'Known apostle source record.' },
    ]);
    const identities = buildTheographicIdentityMap(applyCuratedTheographicIdentityMappings([
      { id: 'bible-atlas-jonah', slug: 'jonah', theographicId: null },
      { id: 'bible-atlas-peter', slug: 'peter', theographicId: null },
    ], mappings));

    expect(mapAssertionIdentities(assertion, identities)).toEqual({
      parentId: null,
      childId: 'bible-atlas-peter',
    });
  });

  it('deduplicates parent records linked through both father and mother fields', () => {
    const people = parseTheographicPeople([
      { id: 'parent', fields: { name: 'Parent' } },
      { id: 'child', fields: { name: 'Child', father: ['parent'], mother: ['parent'] } },
    ]);

    expect(buildTheographicParentAssertions(people)).toEqual([
      expect.objectContaining({
        parentRecordId: 'parent',
        childRecordId: 'child',
        sourceFields: ['father', 'mother'],
      }),
    ]);
  });

  it('keeps parent direction, reports cycles, and does not invent missing verse evidence', () => {
    const people = parseTheographicPeople([
      { id: 'a', fields: { name: 'Same name' } },
      { id: 'b', fields: { name: 'Same name', father: ['a'] } },
      { id: 'c', fields: { name: 'Other', mother: ['b'] } },
      { id: 'a2', fields: { name: 'Same name', father: ['c'] } },
    ]);
    const assertions = buildTheographicParentAssertions(people);

    expect(assertions.map(({ parentRecordId, childRecordId }) => [parentRecordId, childRecordId]))
      .toEqual([['a', 'b'], ['b', 'c'], ['c', 'a2']]);
    expect(assertions.every(({ associatedVerseRecordIds }) => associatedVerseRecordIds.length === 0)).toBe(true);
    expect(findParentAssertionCycles(assertions)).toEqual([]);
    expect(buildTheographicParentAssertions(people)).toEqual(assertions);
    expect(findParentAssertionCycles([
      ...assertions,
      {
        ...assertions[0],
        parentRecordId: 'b',
        childRecordId: 'a',
      },
    ])).toEqual([['a', 'b', 'a']]);
  });

  it('does not match by display name and rejects ambiguous source IDs', () => {
    const people = parseTheographicPeople([
      { id: 'jonah-record', fields: { name: 'Jonah' } },
      { id: 'peter-record', fields: { name: 'Peter', father: ['jonah-record'] } },
    ]);
    const [assertion] = buildTheographicParentAssertions(people);
    const identities = buildTheographicIdentityMap([
      { id: 'prophet', slug: 'jonah', theographicId: 'different-jonah-record' },
      { id: 'peter-1', slug: 'peter', theographicId: 'peter-record' },
      { id: 'peter-2', slug: 'peter-other', theographicId: 'peter-record' },
    ]);

    expect(identities.has('peter-record')).toBe(false);
    expect(mapAssertionIdentities(assertion, identities)).toEqual({
      parentId: null,
      childId: null,
    });
  });

  it('fills newly mapped exact identities without overwriting existing links', () => {
    expect(mergeAssertionIdentityLinks(
      { parentCharacterId: 'curated-parent', childCharacterId: null },
      { parentId: 'curated-parent', childId: 'mapped-child' },
    )).toEqual({
      parentCharacterId: 'curated-parent',
      childCharacterId: 'mapped-child',
    });

    expect(() => mergeAssertionIdentityLinks(
      { parentCharacterId: 'existing-parent', childCharacterId: null },
      { parentId: 'different-parent', childId: null },
    )).toThrow('conflicts with the curated source mapping');
  });

  it('fails on duplicate source IDs and dangling parent references', () => {
    expect(() => parseTheographicPeople([
      { id: 'same', fields: { name: 'One' } },
      { id: 'same', fields: { name: 'Two' } },
    ])).toThrow('Duplicate Theographic person record ID');

    const people = parseTheographicPeople([
      { id: 'child', fields: { name: 'Child', father: ['missing-parent'] } },
    ]);
    expect(() => buildTheographicParentAssertions(people)).toThrow('references missing father record');
  });

  it('rejects invalid curated identity mappings instead of guessing a local character', () => {
    const characters = [{ id: 'peter-id', slug: 'peter', theographicId: null }];
    const mappings = parseCuratedTheographicIdentityMappings([
      { theographicId: 'peter-record', bibleAtlasSlug: 'unknown-peter', reason: 'Incorrect local mapping.' },
    ]);

    expect(() => applyCuratedTheographicIdentityMappings(characters, mappings))
      .toThrow('unknown Bible Atlas slug');
    expect(() => parseCuratedTheographicIdentityMappings([{ theographicId: 'peter-record' }]))
      .toThrow('is incomplete');
  });
});
