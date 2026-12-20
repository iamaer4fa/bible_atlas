import { describe, expect, it } from 'vitest';
import {
  buildUniqueCharacterMatchers,
  extractBibleCitations,
  findCharacterOccurrences,
} from './character-evidence.js';

describe('character evidence extraction', () => {
  it('only matches whole, unambiguous character names', () => {
    const characters = [
      { id: 'noah', canonicalName: 'Noah', aliases: [] },
      { id: 'lamech', canonicalName: 'Lamech', aliases: [] },
      { id: 'other-lamech', canonicalName: 'Lamech (Cainite)', aliases: [] },
      { id: 'on', canonicalName: 'On', aliases: [] },
    ];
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
