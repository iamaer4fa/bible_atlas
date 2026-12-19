/**
 * Import Theographic Bible Metadata as the primary reference source.
 *
 * This script reads Theographic Bible Metadata JSON data (people.json and definitions.json)
 * and imports it into the Bible Atlas Prisma database as the primary character data source.
 *
 * License: CC BY-SA 4.0 (Attribution-ShareAlike 4.0 International)
 * Source: https://github.com/robertrouse/theographic-bible-metadata
 * Commit: 4886c5adb73e2237463cc35d3e97cb4a8614fabd
 *
 * Original upstream files are preserved - this script only reads them.
 */

import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

interface TheographicPerson {
  id: string;
  createdTime: string;
  fields: {
    personLookup?: string;
    personID?: number;
    displayTitle?: string;
    slug: string;
    name: string;
    isProperName?: boolean;
    gender?: string;
    birthYear?: string;
    deathYear?: string;
    birthPlace?: string[];
    deathPlace?: string[];
    memberOf?: string[];
    dictionaryLink?: string;
    dictionaryText?: string;
    verseCount?: number;
    verses?: string[];
    [key: string]: any;
  };
}

interface TheographicDefinition {
  id: string;
  createdTime: string;
  fields: {
    slug: string;
    person?: string[];
    text: string;
    citations?: string[];
    status?: string;
    confidence?: string;
    model?: string;
    generatedAt?: string;
    batchId?: string;
    sources?: string[];
    [key: string]: any;
  };
}

async function main() {
  console.log('🔄 Starting Theographic Bible Metadata import...');
  console.log('⚠️  This will use Theographic data as the primary source.');
  console.log('   Original upstream files are preserved (read-only).');

  // Step 1: Read Theographic data
  const peoplePath = path.resolve(
    './data/sources/theographic/json/people.json'
  );
  const definitionsPath = path.resolve(
    './data/sources/theographic/json/definitions.json'
  );

  if (!fs.existsSync(peoplePath)) {
    throw new Error(`People data not found at ${peoplePath}`);
  }
  if (!fs.existsSync(definitionsPath)) {
    throw new Error(`Definitions data not found at ${definitionsPath}`);
  }

  const peopleData = JSON.parse(fs.readFileSync(peoplePath, 'utf8'));
  const definitionsData = JSON.parse(fs.readFileSync(definitionsPath, 'utf8'));

  const people: TheographicPeople = peopleData;
  const definitions: TheographicDefinitions = definitionsData;

  console.log(`📊 Read ${people.length} people from Theographic people.json`);
  console.log(`📊 Read ${definitions.length} definitions from Theographic definitions.json`);

  // Step 2: Build lookup maps
  // theographic slug -> person record
  const personBySlug: Record<string, TheographicPerson> = {};
  for (const person of people) {
    personBySlug[person.fields.slug] = person;
  }

  // theographic slug -> definition text
  const definitionBySlug: Record<string, TheographicDefinition> = {};
  for (const def of definitions) {
    definitionBySlug[def.fields.slug] = def;
  }

  console.log(
    `📋 Unique slugs in people: ${Object.keys(personBySlug).length}`
  );
  console.log(
    `📋 Unique slugs in definitions: ${Object.keys(definitionBySlug).length}`
  );

  // Step 3: Import/Update characters from Theographic data
  let imported = 0;
  let updated = 0;
  let skipped = 0;

  for (const slug of Object.keys(personBySlug)) {
    const person = personBySlug[slug];
    const definition = definitionBySlug[slug];

    // Map Theographic fields to Prisma BiblicalCharacter
    const data: {
      canonicalName: string;
      slug: string;
      description: string | null;
      characterCategory: string;
      biography: string | null;
      dataStatus: string;
      primaryTranslationId?: string;
      // Additional fields from Theographic (stored in description/metadata)
      theographicId: string;
      gender?: string;
      birthYear?: string;
      deathYear?: string;
      dictionaryLink?: string;
      dictionaryText?: string;
      verseCount?: number;
      verseReferences?: string[];
    } = {
      canonicalName: person.fields.name,
      slug: person.fields.slug,
      description: null,
      characterCategory: categorizeGender(person.fields.gender),
      biography: buildBiography(person, definition),
      dataStatus: 'verified',
      theographicId: person.id,
      gender: person.fields.gender,
      birthYear: person.fields.birthYear,
      deathYear: person.fields.deathYear,
      dictionaryLink: person.fields.dictionaryLink,
      dictionaryText: person.fields.dictionaryText ? person.fields.dictionaryText.substring(0, 500) : undefined,
      verseCount: person.fields.verseCount,
      verseReferences: person.fields.verses,
    };

    // Check if character already exists in BA database
    const existing = await prisma.biblicalCharacter.findUnique({
      where: { slug },
    });

    try {
      if (existing) {
        // Update existing character with Theographic data
        await prisma.biblicalCharacter.update({
          where: { slug },
          data: {
            canonicalName: data.canonicalName,
            description: data.description,
            characterCategory: data.characterCategory,
            biography: data.biography,
            dataStatus: data.dataStatus,
            // Store Theographic metadata in description or extend schema later
            description: data.description
              ? `${data.description}\n\n---\nTheographic ID: ${data.theographicId}\nGender: ${data.gender}\nBirth–Death: ${data.birthYear}-${data.deathYear}\nDictionary: ${data.dictionaryLink}`
              : `Theographic ID: ${data.theographicId}\nGender: ${data.gender}\nBirth–Death: ${data.birthYear}-${data.deathYear}`,
          },
        });
        updated++;
      } else {
        // Create new character from Theographic data
        await prisma.biblicalCharacter.create({
          data: {
            canonicalName: data.canonicalName,
            slug: data.slug,
            description: data.description,
            characterCategory: data.characterCategory,
            biography: data.biography,
            dataStatus: data.dataStatus,
            primaryTranslationId: undefined, // Will be set by other seed scripts
            // Store Theographic metadata in description
            description: `Theographic ID: ${data.theographicId}\nGender: ${data.gender}\nBirth–Death: ${data.birthYear}-${data.deathYear}\n${data.dictionaryLink ? 'Dictionary: ' + data.dictionaryLink.substring(0, 200) : ''}`,
          },
        });
        imported++;
      }
      console.log(`✅ ${data.canonicalName} (${data.slug}) ${existing ? 'updated' : 'created'}`);
    } catch (error) {
      console.error(
        `❌ Failed to ${existing ? 'update' : 'create'} ${slug}: ${error}`
      );
      skipped++;
    }
  }

  console.log(`
📈 Import Summary:
  • Imported (new):  ${imported}
  • Updated (existing): ${updated}
  • Skipped:          ${skipped}
  • Total processed:  ${imported + updated + skipped}
`);

  // Step 4: Print statistics
  const totalChars = await prisma.biblicalCharacter.count();
  console.log(`\n📊 Total characters in database after import: ${totalChars}`);

  await prisma.$disconnect();
}

function categorizeGender(gender?: string): string {
  if (!gender) return 'human';
  const lower = gender.toLowerCase();
  if (lower === 'male') return 'human';
  if (lower === 'female') return 'human';
  if (lower === 'divine' || lower === 'angelic') return lower as 'divine' | 'angelic';
  return 'human';
}

function buildBiography(
  person: TheographicPerson,
  definition?: TheographicDefinition
): string | null {
  const fields = person.fields;
  const parts: string[] = [];

  // Name and basic info
  parts.push(` ${fields.name}`);

  // Dates
  if (fields.birthYear || fields.deathYear) {
    const birth = fields.birthYear ? `b. ${fields.birthYear}` : '';
    const death = fields.deathYear ? `d. ${fields.deathYear}` : '';
    parts.push(birth + ' ' + death);
  }

  // Gender
  if (fields.gender) {
    parts.push(`(${fields.gender})`);
  }

  // Dictionary text (truncated)
  if (fields.dictionaryText) {
    const truncated = fields.dictionaryText.length > 300
      ? fields.dictionaryText.substring(0, 300) + '...'
      : fields.dictionaryText;
    parts.push(truncated);
  }

  // Definition text from definitions.json
  if (definition && definition.fields.text) {
    const defText = definition.fields.text.length > 400
      ? definition.fields.text.substring(0, 400) + '...'
      : definition.fields.text;
    parts.push(defText);
  }

  return parts.join('. ');
}

// Type extensions for JSON parsing
interface TheographicPeople {
  length: number;
  [index: number]: TheographicPerson;
}
interface TheographicPerson {
  id: string;
  createdTime: string;
  fields: {
    personLookup?: string;
    personID?: number;
    displayTitle?: string;
    slug: string;
    name: string;
    isProperName?: boolean;
    gender?: string;
    birthYear?: string;
    deathYear?: string;
    birthPlace?: string[];
    deathPlace?: string[];
    memberOf?: string[];
    dictionaryLink?: string;
    dictionaryText?: string;
    verseCount?: number;
    verses?: string[];
    [key: string]: any;
  };
}

interface TheographicDefinitions {
  length: number;
  [index: number]: TheographicDefinition;
}
interface TheographicDefinition {
  id: string;
  createdTime: string;
  fields: {
    slug: string;
    person?: string[];
    text: string;
    citations?: string[];
    status?: string;
    confidence?: string;
    model?: string;
    generatedAt?: string;
    batchId?: string;
    sources?: string[];
    [key: string]: any;
  };
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});