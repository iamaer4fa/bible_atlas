export interface CharacterNameSource {
  id: string;
  canonicalName: string;
  aliases: { alias: string }[];
}

export interface CharacterNameMatch {
  id: string;
  term: string;
  surfaceForm: string;
}

export interface CharacterVerseSource {
  id: string;
  text: string;
  chapterNumber: number;
  verseNumber: number;
  book: { name: string };
}

export interface CharacterOccurrence {
  characterId: string;
  term: string;
  surfaceForm: string;
  verse: CharacterVerseSource;
}

export interface ParentRelationshipEvidence {
  parentId: string;
  childId: string;
}

export interface FamilyRelationshipEvidence {
  firstId: string;
  secondId: string;
  relationshipType: 'spouse' | 'sibling';
}

export interface BibleCitation {
  book: string;
  chapter: number;
  verse: number;
}

const BIBLE_BOOK_ALIASES: Record<string, string> = {
  '1 chr': '1 Chronicles', '2 chr': '2 Chronicles', '1 cor': '1 Corinthians',
  '2 cor': '2 Corinthians', '1 kgs': '1 Kings', '2 kgs': '2 Kings',
  '1 pet': '1 Peter', '2 pet': '2 Peter', '1 sam': '1 Samuel', '2 sam': '2 Samuel',
  '1 thess': '1 Thessalonians', '2 thess': '2 Thessalonians', '1 tim': '1 Timothy',
  '2 tim': '2 Timothy', '1 john': '1 John', '2 john': '2 John', '3 john': '3 John',
  '1 pet.': '1 Peter', '2 pet.': '2 Peter', '1 sam.': '1 Samuel', '2 sam.': '2 Samuel',
  gen: 'Genesis', exod: 'Exodus', lev: 'Leviticus', num: 'Numbers', deut: 'Deuteronomy',
  josh: 'Joshua', judg: 'Judges', ruth: 'Ruth', ezra: 'Ezra', neh: 'Nehemiah',
  esth: 'Esther', ps: 'Psalms', psalm: 'Psalms', prov: 'Proverbs', eccl: 'Ecclesiastes',
  song: 'Song of Solomon', isa: 'Isaiah', jer: 'Jeremiah', lam: 'Lamentations',
  ezek: 'Ezekiel', dan: 'Daniel', hos: 'Hosea', obad: 'Obadiah', jon: 'Jonah',
  mic: 'Micah', nah: 'Nahum', hab: 'Habakkuk', zeph: 'Zephaniah', hag: 'Haggai',
  zech: 'Zechariah', mal: 'Malachi', matt: 'Matthew', mark: 'Mark', luke: 'Luke',
  john: 'John', acts: 'Acts', rom: 'Romans', gal: 'Galatians', eph: 'Ephesians',
  phil: 'Philippians', col: 'Colossians', phlm: 'Philemon', heb: 'Hebrews',
  jas: 'James', rev: 'Revelation',
};

const CANONICAL_BOOK_NAMES = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra',
  'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon',
  'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos',
  'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah',
  'Malachi', 'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians',
  '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians',
  '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon',
  'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude',
  'Revelation',
];
const SINGLE_CHAPTER_BOOKS = new Set(['Obadiah', 'Philemon', '2 John', '3 John', 'Jude']);
const CANONICAL_BOOK_NAME_BY_LOWER = new Map(
  CANONICAL_BOOK_NAMES.map((name) => [name.toLowerCase(), name]),
);

function normalizeName(name: string): string {
  return name.replace(/\s*\([^)]*\)\s*/g, ' ').trim().toLocaleLowerCase();
}

const ambiguousCommonWords = new Set(['on']);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildUniqueCharacterMatchers(characters: CharacterNameSource[]): CharacterNameMatch[] {
  const ownersByTerm = new Map<string, { owners: Set<string>; terms: Set<string> }>();

  for (const character of characters) {
    const terms = [character.canonicalName, ...character.aliases.map(({ alias }) => alias)];
    for (const candidate of terms) {
      const term = normalizeName(candidate);
      if (term.length < 2 || ambiguousCommonWords.has(term)) continue;
      const entry = ownersByTerm.get(term) ?? { owners: new Set<string>(), terms: new Set<string>() };
      entry.owners.add(character.id);
      entry.terms.add(candidate.replace(/\s*\([^)]*\)\s*/g, ' ').trim());
      ownersByTerm.set(term, entry);
    }
  }

  return [...ownersByTerm.entries()]
    .filter(([, entry]) => entry.owners.size === 1)
    .map(([, entry]) => ({
      id: [...entry.owners][0],
      term: [...entry.terms].sort((left, right) => right.length - left.length)[0],
      surfaceForm: '',
    }))
    .sort((left, right) => right.term.length - left.term.length);
}

export function findCharacterOccurrences(
  verse: CharacterVerseSource,
  matchers: CharacterNameMatch[],
): CharacterOccurrence[] {
  const matches = new Map<string, CharacterOccurrence>();

  for (const matcher of matchers) {
    const expression = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(matcher.term)}(?![\\p{L}\\p{N}])`,
      'u',
    );
    const found = expression.exec(verse.text);
    if (!found) continue;

    const current = matches.get(matcher.id);
    if (!current || matcher.term.length > current.term.length) {
      matches.set(matcher.id, {
        characterId: matcher.id,
        term: matcher.term,
        surfaceForm: found[0],
        verse,
      });
    }
  }

  return [...matches.values()];
}

function hasPattern(text: string, first: string, middle: string, last: string): boolean {
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(first)}(?![\\p{L}\\p{N}])[^.!?]{0,120}${middle}[^.!?]{0,120}(?<![\\p{L}\\p{N}])${escapeRegExp(last)}(?![\\p{L}\\p{N}])`,
    'iu',
  );
  return pattern.test(text);
}

function hasTrailingPattern(
  text: string,
  first: string,
  last: string,
  trailing: string,
  maxBetween = 30,
): boolean {
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(first)}(?![\\p{L}\\p{N}])[^.!?]{0,${maxBetween}}(?<![\\p{L}\\p{N}])${escapeRegExp(last)}(?![\\p{L}\\p{N}])[^.!?]{0,3}${trailing}`,
    'iu',
  );
  return pattern.test(text);
}

function hasNearbyPattern(
  text: string,
  first: string,
  middle: string,
  last: string,
  maxBefore = 40,
  maxAfter = 4,
): boolean {
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(first)}(?![\\p{L}\\p{N}])[^.!?]{0,${maxBefore}}${middle}[^.!?]{0,${maxAfter}}(?<![\\p{L}\\p{N}])${escapeRegExp(last)}(?![\\p{L}\\p{N}])`,
    'iu',
  );
  return pattern.test(text);
}

export function findFamilyRelationships(
  text: string,
  occurrences: CharacterOccurrence[],
): FamilyRelationshipEvidence[] {
  const relationships = new Map<string, FamilyRelationshipEvidence>();

  for (const first of occurrences) {
    for (const second of occurrences) {
      if (first.characterId === second.characterId) continue;

      const spouseMarker = '\\b(?:his|her|their)\\s+(?:wife|husband)\\s+';
      const siblingMarker = '\\b(?:his|her|their)\\s+(?:brother|sister)\\s+';
      const spouse = hasNearbyPattern(
        text,
        first.surfaceForm,
        spouseMarker,
        second.surfaceForm,
        40,
        0,
      )
        || hasNearbyPattern(
          text,
          second.surfaceForm,
          spouseMarker,
          first.surfaceForm,
          40,
          0,
        )
        || hasNearbyPattern(
          text,
          first.surfaceForm,
          '\\b(?:wife|husband) of\\s+',
          second.surfaceForm,
          20,
          0,
        )
        || hasNearbyPattern(
          text,
          second.surfaceForm,
          '\\b(?:wife|husband) of\\s+',
          first.surfaceForm,
          20,
          0,
        )
        || hasNearbyPattern(
          text,
          first.surfaceForm,
          '\\b(?:married|wedded)\\s+(?:to\\s+)?',
          second.surfaceForm,
          20,
          0,
        )
        || hasNearbyPattern(
          text,
          second.surfaceForm,
          '\\b(?:married|wedded)\\s+(?:to\\s+)?',
          first.surfaceForm,
          20,
          0,
        )
        || hasTrailingPattern(
          text,
          first.surfaceForm,
          second.surfaceForm,
          '\\s+(?:his|her|their)\\s+(?:wife|husband)\\b',
          15,
        )
        || hasTrailingPattern(
          text,
          second.surfaceForm,
          first.surfaceForm,
          '\\s+(?:his|her|their)\\s+(?:wife|husband)\\b',
          15,
        );

      const sibling = hasNearbyPattern(
        text,
        first.surfaceForm,
        siblingMarker,
        second.surfaceForm,
        40,
        0,
      )
        || hasNearbyPattern(
          text,
          second.surfaceForm,
          siblingMarker,
          first.surfaceForm,
          40,
          0,
        )
        || hasNearbyPattern(
          text,
          first.surfaceForm,
          '\\b(?:brother|sister) of\\s+',
          second.surfaceForm,
          20,
          0,
        )
        || hasNearbyPattern(
          text,
          second.surfaceForm,
          '\\b(?:brother|sister) of\\s+',
          first.surfaceForm,
          20,
          0,
        )
        || hasNearbyPattern(
          text,
          first.surfaceForm,
          "(?:'s|’s)\\s+(?:brother|sister)\\s+",
          second.surfaceForm,
          20,
          0,
        )
        || hasNearbyPattern(
          text,
          second.surfaceForm,
          "(?:'s|’s)\\s+(?:brother|sister)\\s+",
          first.surfaceForm,
          20,
          0,
        )
        || hasTrailingPattern(
          text,
          first.surfaceForm,
          second.surfaceForm,
          '\\s+(?:his|her|their)\\s+(?:brother|sister)\\b',
          12,
        )
        || hasTrailingPattern(
          text,
          second.surfaceForm,
          first.surfaceForm,
          '\\s+(?:his|her|their)\\s+(?:brother|sister)\\b',
          12,
        )
        || hasTrailingPattern(
          text,
          first.surfaceForm,
          second.surfaceForm,
          '\\s+(?:(?:are|were)\\s+)?(?:brothers|sisters)\\b',
          12,
        )
        || hasTrailingPattern(
          text,
          second.surfaceForm,
          first.surfaceForm,
          '\\s+(?:(?:are|were)\\s+)?(?:brothers|sisters)\\b',
          12,
        )
        || hasTrailingPattern(
          text,
          first.surfaceForm,
          second.surfaceForm,
          "(?:'s|’s)\\s+(?:brother|sister)\\b(?!['’]s)",
          12,
        )
        || hasTrailingPattern(
          text,
          second.surfaceForm,
          first.surfaceForm,
          "(?:'s|’s)\\s+(?:brother|sister)\\b(?!['’]s)",
          12,
        );

      const relationshipType = spouse ? 'spouse' : sibling ? 'sibling' : undefined;
      if (!relationshipType) continue;

      const [firstId, secondId] = [first.characterId, second.characterId].sort();
      relationships.set(`${relationshipType}|${firstId}|${secondId}`, {
        firstId,
        secondId,
        relationshipType,
      });
    }
  }

  return [...relationships.values()];
}

export function findParentRelationships(
  text: string,
  occurrences: CharacterOccurrence[],
): ParentRelationshipEvidence[] {
  const relationships = new Map<string, ParentRelationshipEvidence>();

  for (const first of occurrences) {
    for (const second of occurrences) {
      if (first.characterId === second.characterId) continue;

      const parentToChild = hasPattern(
        text,
        first.surfaceForm,
        '\\b(?:begat|fathered|was the father of|is the father of|bore|gave birth to)\\b',
        second.surfaceForm,
      ) || hasPattern(
        text,
        'to',
        `\\b${escapeRegExp(first.surfaceForm)}\\b[^.!?]{0,60}\\b(?:was|were) born\\b`,
        second.surfaceForm,
      );

      const childToParent = hasPattern(
        text,
        first.surfaceForm,
        '\\b(?:son|daughter|child) of\\b',
        second.surfaceForm,
      ) || hasPattern(
        text,
        first.surfaceForm,
        '\\b(?:bore|was born to|were born to)\\b',
        second.surfaceForm,
      );

      if (parentToChild) {
        const relation = { parentId: first.characterId, childId: second.characterId };
        relationships.set(`${relation.parentId}|${relation.childId}`, relation);
      }
      if (childToParent) {
        const relation = { parentId: second.characterId, childId: first.characterId };
        relationships.set(`${relation.parentId}|${relation.childId}`, relation);
      }
    }
  }

  return [...relationships.values()];
}

export function extractBibleCitations(text: string): BibleCitation[] {
  const books = [...CANONICAL_BOOK_NAMES, ...Object.keys(BIBLE_BOOK_ALIASES)]
    .sort((left, right) => right.length - left.length)
    .map(escapeRegExp);
  const pattern = new RegExp(
    `\\b(${books.join('|')})\\.?\\s+(\\d+)(?::(\\d+)(?:\\s*[-–—]\\s*(?:(\\d+):)?(\\d+))?|\\s*[-–—]\\s*(\\d+))?`,
    'gi',
  );
  const citations = new Map<string, BibleCitation>();

  for (const match of text.matchAll(pattern)) {
    const [, rawBook, startChapter, startVerse, endChapter, endVerse, chapterEnd] = match;
    const book = BIBLE_BOOK_ALIASES[rawBook.toLowerCase()]
      || CANONICAL_BOOK_NAME_BY_LOWER.get(rawBook.toLowerCase())
      || rawBook;
    if (SINGLE_CHAPTER_BOOKS.has(book) && !startVerse) {
      const start = { book, chapter: 1, verse: Number(startChapter) };
      citations.set(`${start.book}|${start.chapter}|${start.verse}`, start);
      const lastVerse = endVerse || chapterEnd;
      if (lastVerse) {
        const end = { book, chapter: 1, verse: Number(lastVerse) };
        citations.set(`${end.book}|${end.chapter}|${end.verse}`, end);
      }
      continue;
    }

    const start = {
      book,
      chapter: Number(startChapter),
      verse: Number(startVerse || 1),
    };
    citations.set(`${start.book}|${start.chapter}|${start.verse}`, start);

    if (endVerse) {
      const end = {
        book,
        chapter: Number(endChapter || startChapter),
        verse: Number(endVerse),
      };
      citations.set(`${end.book}|${end.chapter}|${end.verse}`, end);
    } else if (chapterEnd) {
      const end = { book, chapter: Number(chapterEnd), verse: 1 };
      citations.set(`${end.book}|${end.chapter}|${end.verse}`, end);
    }
  }

  return [...citations.values()];
}
