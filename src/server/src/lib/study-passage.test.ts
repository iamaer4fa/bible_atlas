import { describe, expect, it } from 'vitest';
import { resolvePassage, type PassageBookMappingInput, type PassageVerseInput } from './study-passage.js';

const verifiedMapping: PassageBookMappingInput = {
  status: 'VERIFIED',
  canonProfileId: 'protestant',
  canonicalBookId: 'GEN',
  versificationSchemeId: 'default',
  schemeCanonProfileId: 'protestant',
  canonicalBookBelongsToProfile: true,
};

function verse(verseNumber: number, canonicalVerseNumber: number): PassageVerseInput {
  return {
    verseNumber,
    alignments: [{
      status: 'VERIFIED',
      alignmentType: 'EXACT',
      canonicalVerse: {
        id: `canonical-${canonicalVerseNumber}`,
        canonProfileId: 'protestant',
        canonicalBookId: 'GEN',
        chapterNumber: 1,
        verseNumber: canonicalVerseNumber,
      },
    }],
  };
}

describe('canonical passage resolution', () => {
  it('resolves only verified one-to-one consecutive alignments', () => {
    expect(resolvePassage(verifiedMapping, [verse(1, 1), verse(2, 2)])).toEqual({
      status: 'RESOLVED',
      canonProfileId: 'protestant',
      canonicalBookId: 'GEN',
      versificationSchemeId: 'default',
      canonicalStartVerseId: 'canonical-1',
      canonicalEndVerseId: 'canonical-2',
    });
  });

  it('resolves distinct translation coordinates to the same canonical passage', () => {
    const firstTranslation = resolvePassage(verifiedMapping, [verse(1, 1)]);
    const secondTranslation = resolvePassage(verifiedMapping, [verse(2, 1)]);

    expect(firstTranslation.status).toBe('RESOLVED');
    expect(secondTranslation.status).toBe('RESOLVED');
    expect(secondTranslation.canonicalStartVerseId).toBe(firstTranslation.canonicalStartVerseId);
  });

  it('keeps an absent book mapping explicitly unmapped', () => {
    expect(resolvePassage(null, [verse(1, 1)]).status).toBe('UNMAPPED');
  });

  it('keeps missing verse alignment pending instead of guessing by verse number', () => {
    expect(resolvePassage(verifiedMapping, [{ verseNumber: 1, alignments: [] }]).status)
      .toBe('PENDING');
  });

  it('does not use rejected mapping coordinates as canonical identity', () => {
    expect(resolvePassage({
      ...verifiedMapping,
      status: 'REJECTED',
    }, [verse(1, 1)])).toMatchObject({
      status: 'UNMAPPED',
      canonProfileId: null,
      canonicalBookId: null,
      versificationSchemeId: null,
    });
  });

  it('marks split, merged, and competing alignments ambiguous', () => {
    const combined = verse(1, 1);
    combined.alignments[0].alignmentType = 'COMBINED';
    const partial = verse(1, 1);
    partial.alignments[0].alignmentType = 'PARTIAL';
    const competing = verse(2, 2);
    competing.alignments.push(verse(2, 3).alignments[0]);

    expect(resolvePassage(verifiedMapping, [combined]).status).toBe('AMBIGUOUS');
    expect(resolvePassage(verifiedMapping, [partial]).status).toBe('AMBIGUOUS');
    expect(resolvePassage(verifiedMapping, [competing]).status).toBe('AMBIGUOUS');
  });

  it('ignores rejected and explicitly unmapped assertions while preserving unresolved results', () => {
    const verifiedAndRejected = verse(1, 1);
    verifiedAndRejected.alignments.push({
      ...verse(1, 9).alignments[0],
      status: 'REJECTED',
    });
    const onlyRejected = verse(1, 9);
    onlyRejected.alignments[0].status = 'REJECTED';

    expect(resolvePassage(verifiedMapping, [verifiedAndRejected]).status).toBe('RESOLVED');
    expect(resolvePassage(verifiedMapping, [onlyRejected]).status).toBe('UNMAPPED');
  });

  it('rejects inconsistent book, canon, or versification metadata', () => {
    expect(resolvePassage({
      ...verifiedMapping,
      schemeCanonProfileId: 'different-profile',
    }, [verse(1, 1)]).status).toBe('AMBIGUOUS');
  });

  it('does not resolve non-consecutive canonical verse ranges', () => {
    expect(resolvePassage(verifiedMapping, [verse(1, 1), verse(2, 3)]).status)
      .toBe('AMBIGUOUS');
  });
});
