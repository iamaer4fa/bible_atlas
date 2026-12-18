import { PrismaClient } from '@prisma/client';
import {
  buildUniqueCharacterMatchers,
  extractBibleCitations,
  findFamilyRelationships,
  findCharacterOccurrences,
  findParentRelationships,
  type CharacterOccurrence,
  type CharacterVerseSource,
} from './character-evidence.js';

const prisma = new PrismaClient();
const BATCH_SIZE = 50;

const contextualReferences = [
  { slug: '144000', book: 'Revelation', chapter: 7, verse: 8, surfaceForm: 'twelve thousand' },
  { slug: '144000', book: 'Revelation', chapter: 14, verse: 4, surfaceForm: 'These' },
  { slug: 'solomon', book: '1 Kings', chapter: 3, verse: 12, surfaceForm: 'I have given thee' },
];

function reference(verse: CharacterVerseSource): string {
  return `${verse.book.name} ${verse.chapterNumber}:${verse.verseNumber}`;
}

async function runBatches<T>(items: T[], action: (item: T) => Promise<unknown>) {
  for (let index = 0; index < items.length; index += BATCH_SIZE) {
    await Promise.all(items.slice(index, index + BATCH_SIZE).map(action));
  }
}

async function populateScriptureCharacterData() {
  const translation = await prisma.bibleTranslation.findUnique({ where: { abbreviation: 'WEB' } });
  if (!translation) {
    throw new Error('WEB translation not found; import the Bible before populating character evidence.');
  }

  const sealedServants = await prisma.biblicalCharacter.findUnique({ where: { slug: '144000' } });
  if (sealedServants) {
    await prisma.characterAlias.upsert({
      where: {
        characterId_alias_language: {
          characterId: sealedServants.id,
          alias: 'one hundred forty-four thousand',
          language: 'en',
        },
      },
      update: { sourceReference: 'Revelation 7:4' },
      create: {
        characterId: sealedServants.id,
        alias: 'one hundred forty-four thousand',
        language: 'en',
        aliasType: 'descriptive',
        sourceReference: 'Revelation 7:4',
      },
    });
  }

  const [characters, verses, existingMentions, existingEvents] = await Promise.all([
    prisma.biblicalCharacter.findMany({
      select: {
        id: true,
        slug: true,
        canonicalName: true,
        biography: true,
        aliases: { select: { alias: true } },
      },
    }),
    prisma.bibleVerse.findMany({
      where: { translationId: translation.id },
      select: {
        id: true,
        text: true,
        chapterNumber: true,
        verseNumber: true,
        book: { select: { id: true, name: true } },
      },
      orderBy: [
        { book: { canonicalOrder: 'asc' } },
        { chapterNumber: 'asc' },
        { verseNumber: 'asc' },
      ],
    }),
    prisma.characterMention.findMany({
      select: { id: true, characterId: true, verseId: true, surfaceForm: true },
    }),
    prisma.biblicalEvent.findMany({
      select: { id: true, name: true },
    }),
  ]);
  if (verses.length === 0) {
    throw new Error('No WEB verses were found; import the Bible before populating character evidence.');
  }

  const characterById = new Map(characters.map((character) => [character.id, character]));
  const characterBySlug = new Map(characters.map((character) => [character.slug, character]));
  const matchers = buildUniqueCharacterMatchers(characters);
  const verseByReference = new Map(verses.map((verse) => [
    `${verse.book.name}|${verse.chapterNumber}|${verse.verseNumber}`,
    verse,
  ]));
  const directMentions = new Map<string, CharacterOccurrence>();
  const scriptureAppearances = new Map<string, {
    name: string;
    description: string;
    notes: string;
    participants: Map<string, string[]>;
  }>();
  const parentEvidence = new Map<string, CharacterOccurrence>();
  const familyEvidence = new Map<string, {
    firstId: string;
    secondId: string;
    relationshipType: 'spouse' | 'sibling';
    verse: CharacterVerseSource;
  }>();

  for (const verse of verses) {
    const occurrences = findCharacterOccurrences(verse, matchers);
    if (occurrences.length === 0) continue;

    for (const occurrence of occurrences) {
      directMentions.set(`${occurrence.characterId}|${verse.id}`, occurrence);
    }

    const bookKey = verse.book.id;
    const passage = scriptureAppearances.get(bookKey) ?? {
      name: `Scripture appearances — ${verse.book.name}`,
      description: 'This record groups verses in which a character is explicitly named. It is a Scripture index, not a separate historical event.',
      notes: 'No calendar year is inferred for Scripture appearance records.',
      participants: new Map<string, string[]>(),
    };
    for (const occurrence of occurrences) {
      const refs = passage.participants.get(occurrence.characterId) ?? [];
      refs.push(reference(verse));
      passage.participants.set(occurrence.characterId, refs);
    }
    scriptureAppearances.set(bookKey, passage);

    for (const relation of findParentRelationships(verse.text, occurrences)) {
      const childOccurrence = occurrences.find((item) => item.characterId === relation.childId);
      if (childOccurrence) {
        parentEvidence.set(
          `${relation.parentId}|${relation.childId}`,
          childOccurrence,
        );
      }
    }
    for (const relation of findFamilyRelationships(verse.text, occurrences)) {
      familyEvidence.set(
        `${relation.relationshipType}|${relation.firstId}|${relation.secondId}`,
        { ...relation, verse },
      );
    }
  }

  await prisma.characterMention.updateMany({
    data: { reviewStatus: 'needs_review', mentionType: 'contextual_reference' },
  });

  const ambiguousCharacter = characterBySlug.get('on');
  if (ambiguousCharacter) {
    await prisma.characterMention.deleteMany({
      where: { characterId: ambiguousCharacter.id, extractionMethod: 'rule_based' },
    });
    await prisma.relationshipEvidence.deleteMany({
      where: {
        extractionMethod: 'rule_based',
        relationship: {
          is: {
            OR: [
              { sourceCharacterId: ambiguousCharacter.id },
              { targetCharacterId: ambiguousCharacter.id },
            ],
          },
        },
      },
    });
    const unsupportedRelationships = await prisma.characterRelationship.findMany({
      where: {
        relationshipType: 'parent',
        OR: [
          { sourceCharacterId: ambiguousCharacter.id },
          { targetCharacterId: ambiguousCharacter.id },
        ],
        evidences: { none: {} },
      },
      select: { id: true },
    });
    await prisma.characterRelationship.deleteMany({
      where: { id: { in: unsupportedRelationships.map(({ id }) => id) } },
    });
    await prisma.genealogyEdge.deleteMany({
      where: {
        sourceType: 'web_explicit_parentage',
        OR: [
          { parentId: ambiguousCharacter.id },
          { childId: ambiguousCharacter.id },
        ],
      },
    });
  }

  const existingByCharacterVerse = new Map<string, typeof existingMentions[number]>();
  for (const mention of existingMentions) {
    const key = `${mention.characterId}|${mention.verseId}`;
    if (!existingByCharacterVerse.has(key)) existingByCharacterVerse.set(key, mention);
  }

  const mentionsToCreate: {
    characterId: string;
    verseId: string;
    surfaceForm: string;
    mentionType: string;
    confidence: number;
    extractionMethod: string;
    reviewStatus: string;
  }[] = [];

  for (const occurrence of directMentions.values()) {
    const key = `${occurrence.characterId}|${occurrence.verse.id}`;
    const existing = existingByCharacterVerse.get(key);
    const data = {
      surfaceForm: occurrence.surfaceForm,
      mentionType: 'explicit_name',
      confidence: 0.98,
      extractionMethod: 'rule_based',
      reviewStatus: 'approved',
    };
    if (existing) {
      const collision = await prisma.characterMention.findUnique({
        where: {
          characterId_verseId_surfaceForm: {
            characterId: occurrence.characterId,
            verseId: occurrence.verse.id,
            surfaceForm: occurrence.surfaceForm,
          },
        },
        select: { id: true },
      });
      await prisma.characterMention.update({
        where: { id: collision?.id ?? existing.id },
        data,
      });
    } else {
      mentionsToCreate.push({
        characterId: occurrence.characterId,
        verseId: occurrence.verse.id,
        ...data,
      });
    }
  }

  for (let index = 0; index < mentionsToCreate.length; index += 1000) {
    await prisma.characterMention.createMany({
      data: mentionsToCreate.slice(index, index + 1000),
      skipDuplicates: true,
    });
  }

  const biographySourceMentions = new Map<string, CharacterOccurrence>();
  const profileSources = new Map<string, {
    name: string;
    description: string;
    notes: string;
    participants: Map<string, string[]>;
  }>();
  for (const character of characters) {
    for (const citation of extractBibleCitations(character.biography || '')) {
      const verse = verseByReference.get(`${citation.book}|${citation.chapter}|${citation.verse}`);
      if (!verse) continue;

      const key = `${character.id}|${verse.id}`;
      if (directMentions.has(key)) continue;
      biographySourceMentions.set(key, {
        characterId: character.id,
        term: '',
        surfaceForm: 'Biography source',
        verse,
      });

      const bookKey = verse.book.id;
      const source = profileSources.get(bookKey) ?? {
        name: `Profile sources — ${verse.book.name}`,
        description: 'This record groups Scripture references cited by character biographies. A citation is not by itself proof that the character is explicitly named in the verse.',
        notes: 'No calendar year is inferred for profile source references.',
        participants: new Map<string, string[]>(),
      };
      const refs = source.participants.get(character.id) ?? [];
      refs.push(reference(verse));
      source.participants.set(character.id, refs);
      profileSources.set(bookKey, source);
    }
  }

  await runBatches([...biographySourceMentions.values()], async ({ characterId, verse, surfaceForm }) => {
    await prisma.characterMention.upsert({
      where: {
        characterId_verseId_surfaceForm: {
          characterId,
          verseId: verse.id,
          surfaceForm,
        },
      },
      update: { mentionType: 'contextual_reference', reviewStatus: 'approved' },
      create: {
        characterId,
        verseId: verse.id,
        surfaceForm,
        mentionType: 'contextual_reference',
        confidence: 1,
        extractionMethod: 'curated_biography',
        reviewStatus: 'approved',
      },
    });
  });

  for (const entry of contextualReferences) {
    const character = characterBySlug.get(entry.slug);
    const book = await prisma.bibleBook.findFirst({
      where: { translationId: translation.id, name: entry.book },
      select: { id: true },
    });
    if (!character || !book) continue;
    const verse = await prisma.bibleVerse.findUnique({
      where: {
        translationId_bookId_chapterNumber_verseNumber: {
          translationId: translation.id,
          bookId: book.id,
          chapterNumber: entry.chapter,
          verseNumber: entry.verse,
        },
      },
      select: { id: true },
    });
    if (!verse) throw new Error(`Missing contextual reference ${entry.book} ${entry.chapter}:${entry.verse}`);
    await prisma.characterMention.upsert({
      where: {
        characterId_verseId_surfaceForm: {
          characterId: character.id,
          verseId: verse.id,
          surfaceForm: entry.surfaceForm,
        },
      },
      update: { mentionType: 'contextual_reference', reviewStatus: 'approved' },
      create: {
        characterId: character.id,
        verseId: verse.id,
        surfaceForm: entry.surfaceForm,
        mentionType: 'contextual_reference',
        confidence: 0.9,
        extractionMethod: 'manual',
        reviewStatus: 'approved',
      },
    });
  }

  const obsoleteEvents = existingEvents.filter((event) => event.name.startsWith('Scripture passage — '));
  if (obsoleteEvents.length > 0) {
    await prisma.eventParticipant.deleteMany({
      where: {
        role: 'named_in_passage',
        eventId: { in: obsoleteEvents.map(({ id }) => id) },
      },
    });
    await prisma.biblicalEvent.deleteMany({
      where: { id: { in: obsoleteEvents.map(({ id }) => id) } },
    });
  }
  const scriptureEvents = existingEvents.filter((event) => event.name.startsWith('Scripture appearances — '));
  const profileSourceEvents = existingEvents.filter((event) => event.name.startsWith('Profile sources — '));
  for (const [events, roles] of [
    [scriptureEvents, ['named_in_passage']],
    [profileSourceEvents, ['biography_source']],
  ] as const) {
    if (events.length === 0) continue;
    await prisma.eventParticipant.deleteMany({
      where: {
        role: { in: [...roles] },
        eventId: { in: events.map(({ id }) => id) },
      },
    });
  }
  const eventsByName = new Map(
    existingEvents
      .filter((event) => !event.name.startsWith('Scripture passage — '))
      .map((event) => [event.name, event.id]),
  );
  const eventEntries = [
    ...scriptureAppearances.entries(),
    ...profileSources.entries(),
  ];

  for (const [, passage] of eventEntries) {
    if (eventsByName.has(passage.name)) continue;
    const event = await prisma.biblicalEvent.create({
      data: {
        name: passage.name,
        description: passage.description,
        chronologyType: 'unknown',
        notes: passage.notes,
        confidence: 1,
      },
    });
    eventsByName.set(passage.name, event.id);
  }
  const participantEntries = eventEntries.flatMap(([, passage]) => {
    const eventId = eventsByName.get(passage.name);
    if (!eventId) throw new Error(`Could not resolve seeded passage event: ${passage.name}`);
    const role = passage.name.startsWith('Profile sources — ') ? 'biography_source' : 'named_in_passage';
    return [...passage.participants.entries()].map(([characterId, refs]) => ({
      eventId,
      characterId,
      role,
      refs: [
        ...refs.slice(0, 10),
        ...(refs.length > 10 ? [`${refs.length - 10} more indexed verses in this book`] : []),
      ].join('; '),
    }));
  });

  await runBatches(participantEntries, async ({ eventId, characterId, role, refs }) => {
    await prisma.eventParticipant.upsert({
      where: {
        eventId_characterId_role: {
          eventId,
          characterId,
          role,
        },
      },
      update: { evidenceReference: refs },
      create: {
        eventId,
        characterId,
        role,
        evidenceReference: refs,
      },
    });
  });

  const parentRelations = [...parentEvidence.entries()];
  await runBatches(parentRelations, async ([key, occurrence]) => {
    const [parentId, childId] = key.split('|');
    const parent = characterById.get(parentId);
    const child = characterById.get(childId);
    if (!parent || !child) throw new Error(`Missing character for extracted genealogy edge ${key}`);
    const verseRef = reference(occurrence.verse);
    const supportingNote = `The WEB text explicitly describes ${child.canonicalName} as a child of ${parent.canonicalName}.`;

    const relationship = await prisma.characterRelationship.upsert({
      where: {
        sourceCharacterId_targetCharacterId_relationshipType: {
          sourceCharacterId: parentId,
          targetCharacterId: childId,
          relationshipType: 'parent',
        },
      },
      update: {
        evidenceStatus: 'verified',
        description: `${parent.canonicalName} is identified as a parent of ${child.canonicalName}.`,
      },
      create: {
        sourceCharacterId: parentId,
        targetCharacterId: childId,
        relationshipType: 'parent',
        relationshipDirection: 'unidirectional',
        evidenceStatus: 'verified',
        description: `${parent.canonicalName} is identified as a parent of ${child.canonicalName}.`,
        confidence: 0.95,
      },
    });

    const existingEvidence = await prisma.relationshipEvidence.findFirst({
      where: { relationshipId: relationship.id, verseId: occurrence.verse.id, supportingNote },
      select: { id: true },
    });
    if (!existingEvidence) {
      await prisma.relationshipEvidence.create({
        data: {
          relationshipId: relationship.id,
          verseId: occurrence.verse.id,
          evidenceType: 'explicit_statement',
          supportingNote,
          extractionMethod: 'rule_based',
          reviewStatus: 'approved',
        },
      });
    }

    await prisma.genealogyEdge.upsert({
      where: {
        parentId_childId_sourceType: {
          parentId,
          childId,
          sourceType: 'web_explicit_parentage',
        },
      },
      update: { verseId: occurrence.verse.id, notes: verseRef },
      create: {
        parentId,
        childId,
        sourceType: 'web_explicit_parentage',
        verseId: occurrence.verse.id,
        confidence: 0.95,
        notes: verseRef,
      },
    });
  });

  await prisma.relationshipEvidence.deleteMany({
    where: {
      extractionMethod: 'rule_based',
      supportingNote: { startsWith: 'The WEB text explicitly identifies ' },
      relationship: { is: { relationshipType: { in: ['spouse', 'sibling'] } } },
    },
  });
  await prisma.characterRelationship.deleteMany({
    where: {
      relationshipType: { in: ['spouse', 'sibling'] },
      description: { contains: ' are identified as ' },
      evidences: { none: {} },
    },
  });

  await runBatches([...familyEvidence.entries()], async ([key, evidence]) => {
    const first = characterById.get(evidence.firstId);
    const second = characterById.get(evidence.secondId);
    if (!first || !second) throw new Error(`Missing character for extracted family relationship ${key}`);
    const description = `${first.canonicalName} and ${second.canonicalName} are identified as ${evidence.relationshipType}s.`;
    const supportingNote = `The WEB text explicitly identifies ${first.canonicalName} and ${second.canonicalName} as ${evidence.relationshipType}s.`;
    const relationship = await prisma.characterRelationship.upsert({
      where: {
        sourceCharacterId_targetCharacterId_relationshipType: {
          sourceCharacterId: first.id,
          targetCharacterId: second.id,
          relationshipType: evidence.relationshipType,
        },
      },
      update: {
        relationshipDirection: 'bidirectional',
        evidenceStatus: 'verified',
        description,
      },
      create: {
        sourceCharacterId: first.id,
        targetCharacterId: second.id,
        relationshipType: evidence.relationshipType,
        relationshipDirection: 'bidirectional',
        evidenceStatus: 'verified',
        description,
        confidence: 0.95,
      },
    });

    const existingEvidence = await prisma.relationshipEvidence.findFirst({
      where: {
        relationshipId: relationship.id,
        verseId: evidence.verse.id,
        supportingNote,
      },
      select: { id: true },
    });
    if (!existingEvidence) {
      await prisma.relationshipEvidence.create({
        data: {
          relationshipId: relationship.id,
          verseId: evidence.verse.id,
          evidenceType: 'explicit_statement',
          supportingNote,
          extractionMethod: 'rule_based',
          reviewStatus: 'approved',
        },
      });
    }
  });

  console.log(
    `✅ Scripture character data seeded: ${directMentions.size} explicit character/verse mentions, `
    + `${scriptureAppearances.size} direct-mention books, ${profileSources.size} biography-source books, `
    + `${parentEvidence.size} sourced parent relationships, ${familyEvidence.size} sourced spouse/sibling relationships.`,
  );
}

populateScriptureCharacterData()
  .catch((error) => {
    console.error('❌ Character evidence population failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
