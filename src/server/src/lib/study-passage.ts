export type PassageMappingStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'DISPUTED'
  | 'UNMAPPED';

export type PassageResolutionStatus =
  | 'RESOLVED'
  | 'PENDING'
  | 'AMBIGUOUS'
  | 'UNMAPPED';

export type VerseAlignmentType = 'EXACT' | 'COMBINED' | 'PARTIAL';

export interface CanonicalVerseAlignment {
  id: string;
  canonProfileId: string;
  canonicalBookId: string;
  chapterNumber: number;
  verseNumber: number;
}

export interface PassageVerseInput {
  verseNumber: number;
  alignments: Array<{
    status: PassageMappingStatus;
    alignmentType: VerseAlignmentType;
    canonicalVerse: CanonicalVerseAlignment;
  }>;
}

export interface PassageBookMappingInput {
  status: PassageMappingStatus;
  canonProfileId: string;
  canonicalBookId: string;
  versificationSchemeId: string;
  schemeCanonProfileId: string;
  canonicalBookBelongsToProfile: boolean;
}

export interface PassageResolution {
  status: PassageResolutionStatus;
  canonProfileId: string | null;
  canonicalBookId: string | null;
  versificationSchemeId: string | null;
  canonicalStartVerseId: string | null;
  canonicalEndVerseId: string | null;
}

function unresolved(
  status: PassageResolutionStatus,
  mapping?: PassageBookMappingInput | null,
): PassageResolution {
  if (
    !mapping ||
    mapping.schemeCanonProfileId !== mapping.canonProfileId ||
    !mapping.canonicalBookBelongsToProfile
  ) {
    return {
      status,
      canonProfileId: null,
      canonicalBookId: null,
      versificationSchemeId: null,
      canonicalStartVerseId: null,
      canonicalEndVerseId: null,
    };
  }

  return {
    status,
    canonProfileId: mapping.canonProfileId,
    canonicalBookId: mapping.canonicalBookId,
    versificationSchemeId: mapping.versificationSchemeId,
    canonicalStartVerseId: null,
    canonicalEndVerseId: null,
  };
}

export function resolvePassage(
  mapping: PassageBookMappingInput | null,
  verses: PassageVerseInput[],
): PassageResolution {
  if (!mapping) {
    return unresolved('UNMAPPED');
  }

  if (
    mapping.schemeCanonProfileId !== mapping.canonProfileId ||
    !mapping.canonicalBookBelongsToProfile
  ) {
    return unresolved('AMBIGUOUS');
  }

  if (mapping.status === 'DISPUTED') {
    return unresolved('AMBIGUOUS', mapping);
  }

  if (mapping.status === 'UNMAPPED' || mapping.status === 'REJECTED') {
    return unresolved('UNMAPPED');
  }

  if (mapping.status !== 'VERIFIED') {
    return unresolved('PENDING', mapping);
  }

  if (verses.length === 0) {
    return unresolved('UNMAPPED', mapping);
  }

  const canonicalVerses: CanonicalVerseAlignment[] = [];

  for (const verse of verses) {
    if (verse.alignments.length === 0) {
      return unresolved('PENDING', mapping);
    }

    const activeAlignments = verse.alignments.filter(
      (alignment) => alignment.status !== 'REJECTED' && alignment.status !== 'UNMAPPED',
    );
    if (activeAlignments.length === 0) {
      return unresolved('UNMAPPED', mapping);
    }
    if (activeAlignments.length !== 1) {
      return unresolved('AMBIGUOUS', mapping);
    }

    const [alignment] = activeAlignments;
    if (alignment.status === 'DISPUTED') {
      return unresolved('AMBIGUOUS', mapping);
    }
    if (alignment.status !== 'VERIFIED') {
      return unresolved('PENDING', mapping);
    }
    if (alignment.alignmentType !== 'EXACT') {
      return unresolved('AMBIGUOUS', mapping);
    }

    canonicalVerses.push(alignment.canonicalVerse);
  }

  const first = canonicalVerses[0];
  if (
    first.canonProfileId !== mapping.canonProfileId ||
    first.canonicalBookId !== mapping.canonicalBookId ||
    canonicalVerses.some((verse) =>
      verse.canonProfileId !== first.canonProfileId ||
      verse.canonicalBookId !== first.canonicalBookId ||
      verse.chapterNumber !== first.chapterNumber
    )
  ) {
    return unresolved('AMBIGUOUS', mapping);
  }

  for (let index = 1; index < canonicalVerses.length; index += 1) {
    if (
      verses[index].verseNumber !== verses[index - 1].verseNumber + 1 ||
      canonicalVerses[index].verseNumber !== canonicalVerses[index - 1].verseNumber + 1
    ) {
      return unresolved('AMBIGUOUS', mapping);
    }
  }

  return {
    status: 'RESOLVED',
    canonProfileId: mapping.canonProfileId,
    canonicalBookId: mapping.canonicalBookId,
    versificationSchemeId: mapping.versificationSchemeId,
    canonicalStartVerseId: canonicalVerses[0].id,
    canonicalEndVerseId: canonicalVerses[canonicalVerses.length - 1].id,
  };
}
