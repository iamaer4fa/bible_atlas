import { describe, expect, it } from 'vitest';
import {
  buildUniqueCharacterMatchers,
  extractBibleCitations,
  findFamilyRelationships,
  findCharacterOccurrences,
  findParentRelationships,
} from './character-evidence.js';

const characters = [
  { id: 'noah', canonicalName: 'Noah', aliases: [] },
  { id: 'lamech', canonicalName: 'Lamech', aliases: [] },
  { id: 'other-lamech', canonicalName: 'Lamech (Cainite)', aliases: [] },
  { id: 'on', canonicalName: 'On', aliases: [] },
];

describe('character evidence extraction', () => {
  it('only matches whole, unambiguous character names', () => {
    const matchers = buildUniqueCharacterMatchers(characters);
    const verse = {
      id: 'verse-1',
      text: 'Noah was a just man. A Noahite is not named here. Leave the basket on the table.',
      chapterNumber: 6,
      verseNumber: 9,
      book: { name: 'Genesis' },
    };

    expect(findCharacterOccurrences(verse, matchers).map(({ characterId, surfaceForm }) => ({
      characterId,
      surfaceForm,
    }))).toEqual([{ characterId: 'noah', surfaceForm: 'Noah' }]);
    expect(matchers.some(({ term }) => term.toLowerCase() === 'lamech')).toBe(false);
    expect(matchers.some(({ term }) => term.toLowerCase() === 'on')).toBe(false);
  });

  it('extracts a parent edge only when the verse explicitly states the relation', () => {
    const matchers = buildUniqueCharacterMatchers(characters.slice(0, 2));
    const verse = {
      id: 'verse-2',
      text: 'Noah was the son of Lamech.',
      chapterNumber: 5,
      verseNumber: 28,
      book: { name: 'Genesis' },
    };
    const occurrences = findCharacterOccurrences(verse, matchers);

    expect(findParentRelationships(verse.text, occurrences)).toEqual([
      { parentId: 'lamech', childId: 'noah' },
    ]);
    expect(findParentRelationships('Noah saw Lamech in the field.', occurrences)).toEqual([]);
  });

  it('extracts spouses and siblings only from explicit family wording', () => {
    const matchers = buildUniqueCharacterMatchers([
      { id: 'adam', canonicalName: 'Adam', aliases: [] },
      { id: 'eve', canonicalName: 'Eve', aliases: [] },
      { id: 'cain', canonicalName: 'Cain', aliases: [] },
      { id: 'abel', canonicalName: 'Abel', aliases: [] },
      { id: 'eli', canonicalName: 'Eli', aliases: [] },
      { id: 'elkanah', canonicalName: 'Elkanah', aliases: [] },
      { id: 'aquila', canonicalName: 'Aquila', aliases: [] },
      { id: 'priscilla', canonicalName: 'Priscilla', aliases: [] },
      { id: 'god', canonicalName: 'God', aliases: [] },
      { id: 'moses', canonicalName: 'Moses', aliases: [] },
      { id: 'aaron', canonicalName: 'Aaron', aliases: [] },
      { id: 'abraham', canonicalName: 'Abraham', aliases: [{ alias: 'Abram' }] },
      { id: 'lot', canonicalName: 'Lot', aliases: [] },
      { id: 'isaac', canonicalName: 'Isaac', aliases: [] },
      { id: 'esau', canonicalName: 'Esau', aliases: [] },
      { id: 'jacob', canonicalName: 'Jacob', aliases: [] },
    ]);
    const spouseVerse = {
      id: 'verse-3',
      text: 'Adam knew Eve his wife, and she conceived.',
      chapterNumber: 4,
      verseNumber: 1,
      book: { name: 'Genesis' },
    };
    const siblingVerse = {
      ...spouseVerse,
      text: 'Cain slew Abel his brother.',
      verseNumber: 8,
    };

    expect(findFamilyRelationships(spouseVerse.text, findCharacterOccurrences(spouseVerse, matchers))).toEqual([
      { firstId: 'adam', secondId: 'eve', relationshipType: 'spouse' },
    ]);
    const namedSpouseVerse = {
      ...spouseVerse,
      text: 'Aquila traveled with his wife Priscilla.',
    };
    expect(findFamilyRelationships(
      namedSpouseVerse.text,
      findCharacterOccurrences(namedSpouseVerse, matchers),
    )).toEqual([
      { firstId: 'aquila', secondId: 'priscilla', relationshipType: 'spouse' },
    ]);
    expect(findFamilyRelationships(siblingVerse.text, findCharacterOccurrences(siblingVerse, matchers))).toEqual([
      { firstId: 'abel', secondId: 'cain', relationshipType: 'sibling' },
    ]);
    const namedSiblingVerse = {
      ...spouseVerse,
      text: "Moses is Aaron's brother.",
    };
    expect(findFamilyRelationships(
      namedSiblingVerse.text,
      findCharacterOccurrences(namedSiblingVerse, matchers),
    )).toEqual([
      { firstId: 'aaron', secondId: 'moses', relationshipType: 'sibling' },
    ]);
    expect(findFamilyRelationships(
      'Cain saw Abel in the field.',
      findCharacterOccurrences({ ...siblingVerse, text: 'Cain saw Abel in the field.' }, matchers),
    )).toEqual([]);
    const unrelatedVerse = {
      ...spouseVerse,
      text: 'Eli blessed Elkanah and his wife; later God spoke.',
    };
    expect(findFamilyRelationships(
      unrelatedVerse.text,
      findCharacterOccurrences(unrelatedVerse, matchers),
    )).toEqual([]);
    const cousinVerse = {
      ...spouseVerse,
      text: 'They took Lot, Abram’s brother’s son, who lived in Sodom.',
    };
    expect(findFamilyRelationships(
      cousinVerse.text,
      findCharacterOccurrences(cousinVerse, matchers),
    )).toEqual([]);
    const fatherVerse = {
      ...spouseVerse,
      text: 'Isaac had finished blessing Jacob, and Esau his brother came in.',
    };
    const fatherRelationships = findFamilyRelationships(
      fatherVerse.text,
      findCharacterOccurrences(fatherVerse, matchers),
    );
    expect(fatherRelationships).toContainEqual({
      firstId: 'esau',
      secondId: 'jacob',
      relationshipType: 'sibling',
    });
    expect(fatherRelationships).not.toContainEqual({
      firstId: 'esau',
      secondId: 'isaac',
      relationshipType: 'sibling',
    });
  });

  it('extracts linked source verses from chapter and verse ranges', () => {
    expect(extractBibleCitations('GENESIS 1-2; Luke 1:26–38; 1 Cor. 15:3-4; Jude 14-15')).toEqual([
      { book: 'Genesis', chapter: 1, verse: 1 },
      { book: 'Genesis', chapter: 2, verse: 1 },
      { book: 'Luke', chapter: 1, verse: 26 },
      { book: 'Luke', chapter: 1, verse: 38 },
      { book: '1 Corinthians', chapter: 15, verse: 3 },
      { book: '1 Corinthians', chapter: 15, verse: 4 },
      { book: 'Jude', chapter: 1, verse: 14 },
      { book: 'Jude', chapter: 1, verse: 15 },
    ]);
  });
});
