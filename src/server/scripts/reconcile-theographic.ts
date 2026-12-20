import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Prisma, PrismaClient } from '@prisma/client';
import {
  buildTheographicIdentityMap,
  buildTheographicParentAssertions,
  applyCuratedTheographicIdentityMappings,
  findParentAssertionCycles,
  mergeAssertionIdentityLinks,
  mapAssertionIdentities,
  parseCuratedTheographicIdentityMappings,
  parseTheographicPeople,
  type TheographicParentAssertion,
} from './theographic-reconciliation.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '../../..');
const sourceDirectory = path.join(repositoryRoot, 'data/sources/theographic');
const peoplePath = path.join(sourceDirectory, 'json/people.json');
const identityMappingsPath = path.join(scriptDirectory, 'theographic-identity-mappings.json');
const reportPath = path.join(repositoryRoot, 'reports/theographic-reconciliation.json');
const sourceName = 'Theographic Bible Metadata';
const attribution = 'Theographic Bible Metadata by Robert Rouse, CC BY-SA 4.0: '
  + 'https://creativecommons.org/licenses/by-sa/4.0/. '
  + 'Source: https://github.com/robertrouse/theographic-bible-metadata. '
  + 'Imported relationship assertions are unverified and require editorial review.';

async function main() {
  const apply = process.argv.includes('--apply');
  const rawPeople: unknown = JSON.parse(fs.readFileSync(peoplePath, 'utf8'));
  const people = parseTheographicPeople(rawPeople);
  const rawIdentityMappings: unknown = JSON.parse(fs.readFileSync(identityMappingsPath, 'utf8'));
  const identityMappings = parseCuratedTheographicIdentityMappings(rawIdentityMappings);
  const sourceIds = new Set(people.map((person) => person.id));
  for (const mapping of identityMappings) {
    if (!sourceIds.has(mapping.theographicId)) {
      throw new Error(`Curated mapping references unknown Theographic record ID: ${mapping.theographicId}`);
    }
  }
  const assertions = buildTheographicParentAssertions(people);
  const parentAssertionCycles = findParentAssertionCycles(assertions);
  const sourceCommit = execFileSync(
    'git',
    ['-C', sourceDirectory, 'rev-parse', 'HEAD'],
    { encoding: 'utf8' },
  ).trim();
  const prisma = new PrismaClient();

  try {
    const [characters, relationships] = await Promise.all([
      prisma.biblicalCharacter.findMany({
        select: { id: true, slug: true, theographicId: true },
      }),
      prisma.characterRelationship.findMany({
        select: {
          sourceCharacterId: true,
          targetCharacterId: true,
          relationshipType: true,
        },
      }),
    ]);

    const identities = buildTheographicIdentityMap(
      applyCuratedTheographicIdentityMappings(characters, identityMappings),
    );
    const mappedParentKeys = new Set<string>();
    let matchedAssertions = 0;
    let assertionsWithBothIdentities = 0;
    let partiallyMappedAssertions = 0;
    const identityExamples: Array<{
      assertion: TheographicParentAssertion;
      mappedParentSlug: string | null;
      mappedChildSlug: string | null;
    }> = [];

    for (const assertion of assertions) {
      const { parentId, childId } = mapAssertionIdentities(assertion, identities);
      if (parentId && childId) {
        assertionsWithBothIdentities++;
        mappedParentKeys.add(`${parentId}|${childId}`);
      } else {
        if (parentId || childId) partiallyMappedAssertions++;
        if (identityExamples.length < 20) {
          identityExamples.push({
            assertion,
            mappedParentSlug: parentId ? characters.find(({ id }) => id === parentId)?.slug ?? null : null,
            mappedChildSlug: childId ? characters.find(({ id }) => id === childId)?.slug ?? null : null,
          });
        }
      }
    }

    const existingParentKeys = new Set(
      relationships
        .filter(({ relationshipType }) => relationshipType === 'parent')
        .map(({ sourceCharacterId, targetCharacterId }) => `${sourceCharacterId}|${targetCharacterId}`),
    );
    const mappedCharacterIds = new Set([...identities.values()].map(({ id }) => id));
    const comparableExistingParentKeys = new Set(
      [...existingParentKeys].filter((key) => {
        const [parentId, childId] = key.split('|');
        return mappedCharacterIds.has(parentId) && mappedCharacterIds.has(childId);
      }),
    );
    const matchedParentKeys = new Set(
      [...mappedParentKeys].filter((key) => comparableExistingParentKeys.has(key)),
    );
    matchedAssertions = matchedParentKeys.size;
    const report: Prisma.InputJsonObject = {
      generatedAt: new Date().toISOString(),
      source: {
        repository: 'https://github.com/robertrouse/theographic-bible-metadata',
        commit: sourceCommit,
        people: people.length,
      },
      policy: {
        identityMatching: 'Exact Theographic record ID only; names and slugs are not automatic identity keys.',
        curatedIdentityMappings: identityMappings,
        importBehavior: apply
          ? 'Source assertions are added separately; production relationships are not changed.'
          : 'Analysis only; no database rows are created, updated, or deleted.',
        assertionStatus: 'Pending review; Theographic data is a source, not verification.',
      },
      bibleAtlas: {
        characters: characters.length,
        charactersWithResolvedTheographicIdentity: identities.size,
        parentRelationships: existingParentKeys.size,
      },
      theographic: {
        parentAssertions: assertions.length,
        assertionsWithoutAssociatedVerseRecords: assertions.filter(
          ({ associatedVerseRecordIds }) => associatedVerseRecordIds.length === 0,
        ).length,
        conflictingParentAssertionCycles: parentAssertionCycles,
        assertionsWithBothMappedIdentities: assertionsWithBothIdentities,
        partiallyMappedAssertions,
        assertionsWithNeitherIdentityMapped: assertions.length - assertionsWithBothIdentities - partiallyMappedAssertions,
        assertionsMatchingExistingParentRelationships: matchedAssertions,
        unresolvedAssertions: assertions.length - assertionsWithBothIdentities,
      },
      comparison: {
        sharedParentRelationships: mappedParentKeys.size > 0 ? matchedAssertions : null,
        comparableExistingParentRelationships: comparableExistingParentKeys.size,
        existingParentRelationshipsWithoutMatchedSourceAssertion: assertionsWithBothIdentities > 0
          ? comparableExistingParentKeys.size - matchedAssertions
          : null,
        sourceAssertionsWithoutExistingParentRelationship: assertionsWithBothIdentities > 0
          ? mappedParentKeys.size - matchedAssertions
          : null,
        note: assertionsWithBothIdentities > 0
          ? 'Comparison includes exact source-ID matches only; unmapped identities are excluded.'
          : 'No parent assertion has both endpoints mapped, so overlap cannot be compared safely.',
      },
      unresolvedIdentityExamples: identityExamples.map(({ assertion, ...mapping }) => ({
        assertion: {
          parentRecordId: assertion.parentRecordId,
          childRecordId: assertion.childRecordId,
          parentName: assertion.parentName,
          childName: assertion.childName,
          parentSlug: assertion.parentSlug,
          childSlug: assertion.childSlug,
          associatedVerseRecordIds: assertion.associatedVerseRecordIds,
          sourceFields: assertion.sourceFields,
        },
        ...mapping,
      })),
      identityCollisionPolicy: 'Duplicate display names remain unresolved unless their exact source record IDs are explicitly mapped.',
    };

    if (apply) {
      const sourcePersonById = new Map(people.map((person) => [person.id, person]));
      let assertionsImported = 0;
      let assertionMappingsUpdated = 0;
      await prisma.$transaction(async (transaction) => {
        const importRecord = await transaction.theographicImport.upsert({
          where: {
            sourceName_commitHash: { sourceName, commitHash: sourceCommit },
          },
          update: {
            peopleCount: people.length,
            parentAssertionCount: assertions.length,
            report,
          },
          create: {
            sourceName,
            repositoryUrl: 'https://github.com/robertrouse/theographic-bible-metadata',
            commitHash: sourceCommit,
            attribution,
            peopleCount: people.length,
            parentAssertionCount: assertions.length,
            report,
          },
          select: { id: true },
        });

        for (let index = 0; index < assertions.length; index += 500) {
          const batch = assertions.slice(index, index + 500).map((assertion) => {
            const parent = sourcePersonById.get(assertion.parentRecordId);
            const child = sourcePersonById.get(assertion.childRecordId);
            if (!parent || !child) {
              throw new Error(
                `Could not reconstruct Theographic assertion ${assertion.parentRecordId} -> ${assertion.childRecordId}.`,
              );
            }

            const mapped = mapAssertionIdentities(assertion, identities);
            return {
              importId: importRecord.id,
              parentRecordId: assertion.parentRecordId,
              childRecordId: assertion.childRecordId,
              parentName: assertion.parentName,
              childName: assertion.childName,
              parentSlug: assertion.parentSlug,
              childSlug: assertion.childSlug,
              sourceFields: assertion.sourceFields,
              associatedVerseRecordIds: assertion.associatedVerseRecordIds,
              parentCharacterId: mapped.parentId,
              childCharacterId: mapped.childId,
              rawAssertion: {
                relationshipType: 'parent',
                direction: 'parent_to_child',
                sourceFields: assertion.sourceFields,
                associatedVerseRecordIds: assertion.associatedVerseRecordIds,
              },
            };
          });
          const result = await transaction.theographicRelationshipAssertion.createMany({
            data: batch,
            skipDuplicates: true,
          });
          assertionsImported += result.count;
        }

        for (const assertion of assertions) {
          const mapped = mapAssertionIdentities(assertion, identities);
          if (!mapped.parentId && !mapped.childId) continue;

          const where = {
            importId_parentRecordId_childRecordId: {
              importId: importRecord.id,
              parentRecordId: assertion.parentRecordId,
              childRecordId: assertion.childRecordId,
            },
          };
          const existing = await transaction.theographicRelationshipAssertion.findUnique({
            where,
            select: { parentCharacterId: true, childCharacterId: true },
          });
          if (!existing) {
            throw new Error(
              `Theographic assertion was not stored: ${assertion.parentRecordId} -> ${assertion.childRecordId}.`,
            );
          }

          const merged = mergeAssertionIdentityLinks(existing, mapped);
          if (
            merged.parentCharacterId !== existing.parentCharacterId
            || merged.childCharacterId !== existing.childCharacterId
          ) {
            await transaction.theographicRelationshipAssertion.update({
              where,
              data: merged,
            });
            assertionMappingsUpdated++;
          }
        }
      });
      console.log(
        `Stored ${assertionsImported} new pending source assertions and updated ${assertionMappingsUpdated} exact-ID links; existing review decisions were retained.`,
      );
    }

    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(JSON.stringify(report, null, 2));
    console.log(`\nWrote ${path.relative(repositoryRoot, reportPath)}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('Theographic reconciliation analysis failed:', error);
  process.exitCode = 1;
});
