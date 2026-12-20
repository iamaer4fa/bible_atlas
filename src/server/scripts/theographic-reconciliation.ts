export interface TheographicPerson {
  id: string;
  fields: {
    name?: string;
    slug?: string;
    father?: string[];
    mother?: string[];
    [key: string]: unknown;
  };
}

export interface TheographicParentAssertion {
  parentRecordId: string;
  childRecordId: string;
  parentName: string;
  childName: string;
  parentSlug: string | null;
  childSlug: string | null;
  associatedVerseRecordIds: string[];
  sourceFields: ('father' | 'mother')[];
}

export function findParentAssertionCycles(assertions: TheographicParentAssertion[]): string[][] {
  const childrenByParent = new Map<string, Set<string>>();
  for (const assertion of assertions) {
    const children = childrenByParent.get(assertion.parentRecordId) ?? new Set<string>();
    children.add(assertion.childRecordId);
    childrenByParent.set(assertion.parentRecordId, children);
  }

  const states = new Map<string, 'visiting' | 'visited'>();
  const path: string[] = [];
  const cycles = new Map<string, string[]>();

  function visit(personId: string) {
    states.set(personId, 'visiting');
    path.push(personId);

    for (const childId of childrenByParent.get(personId) ?? []) {
      if (states.get(childId) === 'visiting') {
        const cycle = path.slice(path.indexOf(childId));
        const rotations = cycle.map((_, index) => [...cycle.slice(index), ...cycle.slice(0, index)]);
        rotations.sort((left, right) => left.join('|').localeCompare(right.join('|')));
        const canonical = rotations[0];
        cycles.set(canonical.join('|'), [...canonical, canonical[0]]);
      } else if (!states.has(childId)) {
        visit(childId);
      }
    }

    path.pop();
    states.set(personId, 'visited');
  }

  for (const personId of childrenByParent.keys()) {
    if (!states.has(personId)) visit(personId);
  }

  return [...cycles.values()];
}

export interface BibleAtlasIdentity {
  id: string;
  slug: string;
  theographicId: string | null;
}

export interface CuratedTheographicIdentityMapping {
  theographicId: string;
  bibleAtlasSlug: string;
  reason: string;
}

export function parseTheographicPeople(value: unknown): TheographicPerson[] {
  if (!Array.isArray(value)) {
    throw new Error('Theographic people data must be a JSON array.');
  }

  const seenIds = new Set<string>();
  return value.map((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Theographic person at index ${index} must be an object.`);
    }

    const record = entry as Record<string, unknown>;
    const fields = record.fields;
    if (
      typeof record.id !== 'string'
      || !fields
      || typeof fields !== 'object'
      || Array.isArray(fields)
      || typeof (fields as Record<string, unknown>).name !== 'string'
    ) {
      throw new Error(`Theographic person at index ${index} is missing its record ID or name.`);
    }
    if (seenIds.has(record.id)) {
      throw new Error(`Duplicate Theographic person record ID: ${record.id}`);
    }
    seenIds.add(record.id);

    return {
      id: record.id,
      fields: fields as TheographicPerson['fields'],
    };
  });
}

export function buildTheographicParentAssertions(
  people: TheographicPerson[],
): TheographicParentAssertion[] {
  const personById = new Map(people.map((person) => [person.id, person]));
  const assertions = new Map<string, TheographicParentAssertion>();
  const verseIds = (person: TheographicPerson): string[] => {
    const value = person.fields.verses ?? [];
    if (!Array.isArray(value) || value.some((id) => typeof id !== 'string')) {
      throw new Error(`Invalid verse record IDs on Theographic person ${person.id}.`);
    }
    return value;
  };

  for (const child of people) {
    for (const sourceField of ['father', 'mother'] as const) {
      const parentIds = child.fields[sourceField] ?? [];
      if (!Array.isArray(parentIds) || parentIds.some((id) => typeof id !== 'string')) {
        throw new Error(`Invalid ${sourceField} record IDs on Theographic person ${child.id}.`);
      }

      for (const parentRecordId of parentIds) {
        const parent = personById.get(parentRecordId);
        if (!parent) {
          throw new Error(
            `Theographic person ${child.id} references missing ${sourceField} record ${parentRecordId}.`,
          );
        }
        if (parent.id === child.id) {
          throw new Error(`Theographic person ${child.id} cannot be its own parent.`);
        }

        const key = `${parent.id}|${child.id}`;
        const existing = assertions.get(key);
        if (existing) {
          if (!existing.sourceFields.includes(sourceField)) {
            existing.sourceFields.push(sourceField);
          }
          existing.associatedVerseRecordIds = [
            ...new Set([
              ...existing.associatedVerseRecordIds,
              ...verseIds(parent),
              ...verseIds(child),
            ]),
          ];
          continue;
        }

        assertions.set(key, {
          parentRecordId: parent.id,
          childRecordId: child.id,
          parentName: parent.fields.name ?? '',
          childName: child.fields.name ?? '',
          parentSlug: parent.fields.slug ?? null,
          childSlug: child.fields.slug ?? null,
          associatedVerseRecordIds: [...new Set([...verseIds(parent), ...verseIds(child)])],
          sourceFields: [sourceField],
        });
      }
    }
  }

  return [...assertions.values()];
}

export function mapAssertionIdentities(
  assertion: TheographicParentAssertion,
  peopleById: Map<string, BibleAtlasIdentity>,
): { parentId: string | null; childId: string | null } {
  const parentId = peopleById.get(assertion.parentRecordId)?.id ?? null;
  const childId = peopleById.get(assertion.childRecordId)?.id ?? null;
  return { parentId, childId };
}

export function mergeAssertionIdentityLinks(
  existing: { parentCharacterId: string | null; childCharacterId: string | null },
  mapped: { parentId: string | null; childId: string | null },
): { parentCharacterId: string | null; childCharacterId: string | null } {
  if (existing.parentCharacterId && mapped.parentId && existing.parentCharacterId !== mapped.parentId) {
    throw new Error('Theographic assertion parent identity conflicts with the curated source mapping.');
  }
  if (existing.childCharacterId && mapped.childId && existing.childCharacterId !== mapped.childId) {
    throw new Error('Theographic assertion child identity conflicts with the curated source mapping.');
  }

  return {
    parentCharacterId: existing.parentCharacterId ?? mapped.parentId,
    childCharacterId: existing.childCharacterId ?? mapped.childId,
  };
}

export function parseCuratedTheographicIdentityMappings(value: unknown): CuratedTheographicIdentityMapping[] {
  if (!Array.isArray(value)) {
    throw new Error('Curated Theographic identity mappings must be a JSON array.');
  }

  return value.map((entry, index) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(`Curated Theographic identity mapping at index ${index} must be an object.`);
    }
    const mapping = entry as Record<string, unknown>;
    if (
      typeof mapping.theographicId !== 'string'
      || typeof mapping.bibleAtlasSlug !== 'string'
      || typeof mapping.reason !== 'string'
    ) {
      throw new Error(`Curated Theographic identity mapping at index ${index} is incomplete.`);
    }
    return {
      theographicId: mapping.theographicId,
      bibleAtlasSlug: mapping.bibleAtlasSlug,
      reason: mapping.reason,
    };
  });
}

export function buildTheographicIdentityMap(
  people: BibleAtlasIdentity[],
): Map<string, BibleAtlasIdentity> {
  const bySourceId = new Map<string, BibleAtlasIdentity>();
  const ambiguousSourceIds = new Set<string>();

  for (const person of people) {
    if (!person.theographicId) continue;
    if (bySourceId.has(person.theographicId)) {
      ambiguousSourceIds.add(person.theographicId);
    } else {
      bySourceId.set(person.theographicId, person);
    }
  }

  for (const sourceId of ambiguousSourceIds) {
    bySourceId.delete(sourceId);
  }

  return bySourceId;
}

export function applyCuratedTheographicIdentityMappings(
  characters: BibleAtlasIdentity[],
  mappings: CuratedTheographicIdentityMapping[],
): BibleAtlasIdentity[] {
  const charactersBySlug = new Map(characters.map((character) => [character.slug, character]));
  const identitiesByCharacterId = new Map(characters.map((character) => [character.id, character]));
  const sourceIds = new Set<string>();
  const slugs = new Set<string>();

  for (const mapping of mappings) {
    if (!mapping.theographicId || !mapping.bibleAtlasSlug || !mapping.reason) {
      throw new Error('Curated Theographic identity mappings require a source ID, local slug, and reason.');
    }
    if (sourceIds.has(mapping.theographicId) || slugs.has(mapping.bibleAtlasSlug)) {
      throw new Error('Curated Theographic identity mappings must not repeat source IDs or Bible Atlas slugs.');
    }
    sourceIds.add(mapping.theographicId);
    slugs.add(mapping.bibleAtlasSlug);

    const character = charactersBySlug.get(mapping.bibleAtlasSlug);
    if (!character) {
      throw new Error(`Curated Theographic mapping references unknown Bible Atlas slug: ${mapping.bibleAtlasSlug}`);
    }
    if (character.theographicId && character.theographicId !== mapping.theographicId) {
      throw new Error(`Bible Atlas character ${mapping.bibleAtlasSlug} already maps to a different Theographic ID.`);
    }

    const conflictingCharacter = characters.find(
      (candidate) => candidate.theographicId === mapping.theographicId && candidate.id !== character.id,
    );
    if (conflictingCharacter) {
      throw new Error(`Theographic ID ${mapping.theographicId} is already assigned to another Bible Atlas character.`);
    }

    identitiesByCharacterId.set(character.id, { ...character, theographicId: mapping.theographicId });
  }

  return [...identitiesByCharacterId.values()];
}
