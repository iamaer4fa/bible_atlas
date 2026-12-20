import { randomUUID } from 'node:crypto';
import { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { requireAuthenticatedUser } from '../lib/authorization.js';
import { requireTrustedOrigin } from '../lib/csrf.js';
const prisma = new PrismaClient();
const editorRoles = ['EDITOR', 'ADMIN'];
const entityTypes = ['character', 'alias', 'relationship', 'genealogy', 'event', 'location', 'eventParticipant', 'eventLocation'];
const operations = ['CREATE', 'UPDATE', 'ARCHIVE', 'RESTORE'];
const statusValues = ['draft', 'verified', 'disputed', 'merged', 'archived'];
const characterSchema = z.object({
    canonicalName: z.string().trim().min(1).max(200),
    slug: z.string().trim().min(1).max(220).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    description: z.string().max(10000).nullable(),
    characterCategory: z.string().trim().min(1).max(80),
    biography: z.string().max(50000).nullable(),
    dataStatus: z.enum(statusValues),
    primaryTranslationId: z.string().uuid().nullable(),
}).strict();
const aliasSchema = z.object({
    characterId: z.string().uuid(),
    alias: z.string().trim().min(1).max(200),
    language: z.string().trim().min(2).max(20),
    aliasType: z.string().trim().min(1).max(80),
    sourceReference: z.string().max(1000).nullable(),
    isPrimary: z.boolean(),
    archived: z.boolean(),
}).strict();
const evidenceSchema = z.object({
    verseId: z.string().uuid(),
    evidenceType: z.string().trim().min(1).max(80),
    supportingNote: z.string().max(4000).nullable(),
}).strict();
const relationshipSchema = z.object({
    sourceCharacterId: z.string().uuid(),
    targetCharacterId: z.string().uuid(),
    relationshipType: z.string().trim().min(1).max(100),
    relationshipDirection: z.enum(['unidirectional', 'bidirectional']),
    evidenceStatus: z.string().trim().min(1).max(80),
    description: z.string().max(10000).nullable(),
    confidence: z.number().min(0).max(1),
    evidences: z.array(evidenceSchema).max(100),
    archived: z.boolean(),
}).strict().superRefine((values, context) => {
    const seen = new Set();
    for (const evidence of values.evidences) {
        const key = `${evidence.verseId}:${evidence.evidenceType}`;
        if (seen.has(key)) {
            context.addIssue({
                code: 'custom',
                path: ['evidences'],
                message: 'A verse and evidence type may only be included once',
            });
            return;
        }
        seen.add(key);
    }
});
const genealogySchema = z.object({
    parentId: z.string().uuid(),
    childId: z.string().uuid(),
    spouseId: z.string().uuid().nullable(),
    sourceType: z.literal('bible_atlas_editorial'),
    verseId: z.string().uuid().nullable(),
    generationNumber: z.number().int().nullable(),
    confidence: z.number().min(0).max(1),
    notes: z.string().max(10000).nullable(),
    archived: z.boolean(),
}).strict();
const eventSchema = z.object({
    name: z.string().trim().min(1).max(300),
    description: z.string().max(20000).nullable(),
    chronologyStart: z.number().int().nullable(),
    chronologyEnd: z.number().int().nullable(),
    chronologyType: z.string().max(80).nullable(),
    confidence: z.number().min(0).max(1),
    notes: z.string().max(10000).nullable(),
    archived: z.boolean(),
}).strict().superRefine((values, context) => {
    if (values.chronologyStart !== null && values.chronologyEnd !== null && values.chronologyStart > values.chronologyEnd) {
        context.addIssue({
            code: 'custom',
            path: ['chronologyEnd'],
            message: 'Chronology end must not precede chronology start',
        });
    }
});
const locationSchema = z.object({
    name: z.string().trim().min(1).max(300),
    description: z.string().max(20000).nullable(),
    ancientRegion: z.string().max(300).nullable(),
    modernIdentification: z.string().max(1000).nullable(),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    locationConfidence: z.string().max(80).nullable(),
    notes: z.string().max(10000).nullable(),
    archived: z.boolean(),
}).strict();
const eventParticipantSchema = z.object({
    eventId: z.string().uuid(),
    characterId: z.string().uuid(),
    role: z.string().trim().min(1).max(100),
    evidenceReference: z.string().max(500).nullable(),
    verseId: z.string().uuid().nullable(),
    archived: z.boolean(),
}).strict();
const eventLocationSchema = z.object({
    eventId: z.string().uuid(),
    locationId: z.string().uuid(),
    evidenceReference: z.string().max(500).nullable(),
    verseId: z.string().uuid().nullable(),
    archived: z.boolean(),
}).strict();
const schemas = {
    character: characterSchema,
    alias: aliasSchema,
    relationship: relationshipSchema,
    genealogy: genealogySchema,
    event: eventSchema,
    location: locationSchema,
    eventParticipant: eventParticipantSchema,
    eventLocation: eventLocationSchema,
};
const changeSchema = z.object({
    entityType: z.enum(entityTypes),
    entityId: z.string().uuid().optional(),
    operation: z.enum(operations),
    values: z.record(z.string(), z.unknown()).default({}),
    changeReason: z.string().trim().min(8).max(2000),
}).strict();
const listQuerySchema = z.object({
    status: z.enum(['PENDING', 'PUBLISHED', 'REJECTED']).default('PENDING'),
    entityType: z.enum(entityTypes).optional(),
    limit: z.coerce.number().int().positive().max(100).default(50),
    offset: z.coerce.number().int().nonnegative().default(0),
});
const reviewSchema = z.object({
    note: z.string().trim().max(2000).optional(),
});
const userQuerySchema = z.object({
    q: z.string().trim().max(200).optional(),
    limit: z.coerce.number().int().positive().max(100).default(50),
    offset: z.coerce.number().int().nonnegative().default(0),
});
const updateUserSchema = z.object({
    role: z.enum(['USER', 'EDITOR', 'ADMIN']).optional(),
    isActive: z.boolean().optional(),
    changeReason: z.string().trim().min(8).max(2000),
}).strict().refine((value) => value.role !== undefined || value.isActive !== undefined, {
    message: 'Provide a role or account status change',
});
const verseLookupSchema = z.object({
    bookId: z.string().uuid(),
    chapter: z.coerce.number().int().positive(),
    verse: z.coerce.number().int().positive(),
});
const contentQuerySchema = z.object({
    entityType: z.enum(entityTypes),
    q: z.string().trim().max(200).optional(),
    limit: z.coerce.number().int().positive().max(200).default(100),
});
class EditorialError extends Error {
    statusCode;
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'EditorialError';
    }
}
function inputJson(value) {
    const normalized = JSON.parse(JSON.stringify(value));
    if (!normalized || typeof normalized !== 'object' || Array.isArray(normalized)) {
        throw new Error('Editorial revision snapshots must be JSON objects');
    }
    return normalized;
}
export function stableJson(value) {
    if (value === null || typeof value !== 'object')
        return JSON.stringify(value) ?? 'undefined';
    if (Array.isArray(value))
        return `[${value.map(stableJson).join(',')}]`;
    const record = value;
    return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`).join(',')}}`;
}
function validate(entityType, value) {
    const result = schemas[entityType].safeParse(value);
    if (!result.success) {
        throw new EditorialError(`Invalid ${entityType} values: ${result.error.issues.map((issue) => issue.message).join('; ')}`, 400);
    }
    return result.data;
}
function rejectUnknownClientFields(entityType, values, role) {
    if (entityType === 'character' && Object.hasOwn(values, 'dataStatus') && role !== 'ADMIN') {
        throw new EditorialError('Only administrators may set character review status', 403);
    }
    if (Object.hasOwn(values, 'archived')) {
        throw new EditorialError('Archival status is controlled by the operation, not the submitted values', 400);
    }
}
async function readEntity(tx, entityType, entityId) {
    switch (entityType) {
        case 'character': {
            const row = await tx.biblicalCharacter.findUnique({ where: { id: entityId } });
            if (!row)
                return null;
            return {
                archived: row.dataStatus === 'archived',
                values: {
                    canonicalName: row.canonicalName,
                    slug: row.slug,
                    description: row.description,
                    characterCategory: row.characterCategory,
                    biography: row.biography,
                    dataStatus: row.dataStatus,
                    primaryTranslationId: row.primaryTranslationId,
                },
            };
        }
        case 'alias': {
            const row = await tx.characterAlias.findUnique({ where: { id: entityId } });
            if (!row)
                return null;
            return {
                archived: row.archivedAt !== null,
                values: {
                    characterId: row.characterId,
                    alias: row.alias,
                    language: row.language,
                    aliasType: row.aliasType,
                    sourceReference: row.sourceReference,
                    isPrimary: row.isPrimary,
                    archived: row.archivedAt !== null,
                },
            };
        }
        case 'relationship': {
            const row = await tx.characterRelationship.findUnique({
                where: { id: entityId },
                include: {
                    evidences: {
                        where: { reviewStatus: { not: 'rejected' } },
                        include: { verse: { include: { book: true } } },
                        orderBy: [{ verseId: 'asc' }, { evidenceType: 'asc' }, { id: 'asc' }],
                    },
                },
            });
            if (!row)
                return null;
            return {
                archived: row.reviewStatus === 'REJECTED',
                values: {
                    sourceCharacterId: row.sourceCharacterId,
                    targetCharacterId: row.targetCharacterId,
                    relationshipType: row.relationshipType,
                    relationshipDirection: row.relationshipDirection,
                    evidenceStatus: row.evidenceStatus,
                    description: row.description,
                    confidence: Number(row.confidence),
                    evidences: row.evidences.map((evidence) => ({
                        verseId: evidence.verseId,
                        evidenceType: evidence.evidenceType,
                        supportingNote: evidence.supportingNote,
                    })),
                    archived: row.reviewStatus === 'REJECTED',
                },
                scriptureReferences: Object.fromEntries(row.evidences.map((evidence) => [
                    evidence.verseId,
                    `${evidence.verse.book.name} ${evidence.verse.chapterNumber}:${evidence.verse.verseNumber}`,
                ])),
            };
        }
        case 'genealogy': {
            const row = await tx.genealogyEdge.findUnique({
                where: { id: entityId },
                include: { verse: { include: { book: true } } },
            });
            if (!row)
                return null;
            return {
                archived: row.reviewStatus === 'REJECTED',
                values: {
                    parentId: row.parentId,
                    childId: row.childId,
                    spouseId: row.spouseId,
                    sourceType: row.sourceType,
                    verseId: row.verseId,
                    generationNumber: row.generationNumber,
                    confidence: Number(row.confidence),
                    notes: row.notes,
                    archived: row.reviewStatus === 'REJECTED',
                },
                scriptureReference: row.verse
                    ? `${row.verse.book.name} ${row.verse.chapterNumber}:${row.verse.verseNumber}`
                    : null,
            };
        }
        case 'event': {
            const row = await tx.biblicalEvent.findUnique({ where: { id: entityId } });
            if (!row)
                return null;
            return {
                archived: row.archivedAt !== null,
                values: {
                    name: row.name,
                    description: row.description,
                    chronologyStart: row.chronologyStart,
                    chronologyEnd: row.chronologyEnd,
                    chronologyType: row.chronologyType,
                    confidence: Number(row.confidence),
                    notes: row.notes,
                    archived: row.archivedAt !== null,
                },
            };
        }
        case 'location': {
            const row = await tx.biblicalLocation.findUnique({ where: { id: entityId } });
            if (!row)
                return null;
            return {
                archived: row.archivedAt !== null,
                values: {
                    name: row.name,
                    description: row.description,
                    ancientRegion: row.ancientRegion,
                    modernIdentification: row.modernIdentification,
                    latitude: row.latitude === null ? null : Number(row.latitude),
                    longitude: row.longitude === null ? null : Number(row.longitude),
                    locationConfidence: row.locationConfidence,
                    notes: row.notes,
                    archived: row.archivedAt !== null,
                },
            };
        }
        case 'eventParticipant': {
            const row = await tx.eventParticipant.findUnique({
                where: { id: entityId },
                include: {
                    verse: { include: { book: true } },
                },
            });
            if (!row)
                return null;
            return {
                archived: row.archivedAt !== null,
                values: {
                    eventId: row.eventId,
                    characterId: row.characterId,
                    role: row.role,
                    evidenceReference: row.evidenceReference,
                    verseId: row.verseId,
                    archived: row.archivedAt !== null,
                },
                scriptureReference: row.verse
                    ? `${row.verse.book.name} ${row.verse.chapterNumber}:${row.verse.verseNumber}`
                    : row.evidenceReference,
            };
        }
        case 'eventLocation': {
            const row = await tx.eventLocation.findUnique({
                where: { id: entityId },
                include: {
                    verse: { include: { book: true } },
                },
            });
            if (!row)
                return null;
            return {
                archived: row.archivedAt !== null,
                values: {
                    eventId: row.eventId,
                    locationId: row.locationId,
                    evidenceReference: row.evidenceReference,
                    verseId: row.verseId,
                    archived: row.archivedAt !== null,
                },
                scriptureReference: row.verse
                    ? `${row.verse.book.name} ${row.verse.chapterNumber}:${row.verse.verseNumber}`
                    : row.evidenceReference,
            };
        }
    }
}
function defaultValues(entityType) {
    switch (entityType) {
        case 'character':
            return { description: null, biography: null, dataStatus: 'draft', primaryTranslationId: null };
        case 'alias':
            return { language: 'en', sourceReference: null, isPrimary: false, archived: false };
        case 'relationship':
            return { relationshipDirection: 'unidirectional', evidenceStatus: 'proposed', description: null, confidence: 0.8, evidences: [], archived: false };
        case 'genealogy':
            return { spouseId: null, sourceType: 'bible_atlas_editorial', verseId: null, generationNumber: null, confidence: 0.9, notes: null, archived: false };
        case 'event':
            return { description: null, chronologyStart: null, chronologyEnd: null, chronologyType: null, confidence: 0.7, notes: null, archived: false };
        case 'location':
            return { description: null, ancientRegion: null, modernIdentification: null, latitude: null, longitude: null, locationConfidence: null, notes: null, archived: false };
        case 'eventParticipant':
            return { evidenceReference: null, verseId: null, archived: false };
        case 'eventLocation':
            return { evidenceReference: null, verseId: null, archived: false };
    }
}
export function makeNextValues(entityType, operation, submitted, current, role) {
    rejectUnknownClientFields(entityType, submitted, role);
    if (operation === 'ARCHIVE') {
        if (!current)
            throw new EditorialError('Content record not found', 404);
        if (entityType === 'genealogy' && current.values.sourceType !== 'bible_atlas_editorial') {
            throw new EditorialError('Imported genealogy assertions cannot be archived; reject the source assertion instead', 409);
        }
        if (current.archived)
            throw new EditorialError('Content record is already archived', 409);
        const values = { ...current.values };
        if (entityType === 'character')
            values.dataStatus = 'archived';
        else
            values.archived = true;
        return validate(entityType, values);
    }
    if (operation === 'RESTORE') {
        if (!current)
            throw new EditorialError('Content record not found', 404);
        if (entityType === 'genealogy' && current.values.sourceType !== 'bible_atlas_editorial') {
            throw new EditorialError('Imported genealogy assertions cannot be restored through editorial content', 409);
        }
        if (!current.archived)
            throw new EditorialError('Content record is not archived', 409);
        const values = { ...current.values };
        if (entityType === 'character')
            values.dataStatus = 'draft';
        else
            values.archived = false;
        if (entityType === 'relationship')
            values.evidenceStatus = 'proposed';
        if (entityType === 'genealogy') {
            values.sourceType = 'bible_atlas_editorial';
        }
        return validate(entityType, values);
    }
    const defaults = defaultValues(entityType);
    const baseValues = operation === 'CREATE' ? defaults : current?.values;
    if (!baseValues)
        throw new EditorialError('Content record not found', 404);
    if (operation === 'CREATE' && current)
        throw new EditorialError('Content record already exists', 409);
    if (operation === 'UPDATE' && !current)
        throw new EditorialError('Content record not found', 404);
    if (operation === 'UPDATE' && current?.archived)
        throw new EditorialError('Restore archived content before editing it', 409);
    if (entityType === 'genealogy' && operation === 'UPDATE' && current?.values.sourceType !== 'bible_atlas_editorial') {
        throw new EditorialError('Imported genealogy assertions cannot be edited; submit a separate editorial assertion', 409);
    }
    if (entityType === 'character' &&
        operation === 'CREATE' &&
        role !== 'ADMIN' &&
        Object.hasOwn(submitted, 'dataStatus')) {
        throw new EditorialError('Only administrators may set character review status', 403);
    }
    const values = { ...baseValues, ...submitted };
    if (entityType !== 'character') {
        values.archived = false;
    }
    else if (role !== 'ADMIN') {
        values.dataStatus = operation === 'CREATE' ? 'draft' : current?.values.dataStatus ?? 'draft';
    }
    const result = validate(entityType, values);
    if (entityType === 'relationship' && result.sourceCharacterId === result.targetCharacterId) {
        throw new EditorialError('A character cannot have a relationship with itself', 400);
    }
    if (entityType === 'relationship'
        && ['parent', 'begotten_son'].includes(String(result.relationshipType))
        && result.relationshipDirection !== 'unidirectional') {
        throw new EditorialError('Parent and begotten-son relationships must be directed from source to target', 400);
    }
    if (entityType === 'genealogy' && result.parentId === result.childId) {
        throw new EditorialError('A character cannot be their own parent', 400);
    }
    return result;
}
async function latestPublishedRevisionNumber(tx, entityType, entityId) {
    const revision = await tx.contentRevision.findFirst({
        where: { entityType, entityId, status: 'PUBLISHED' },
        orderBy: { revisionNumber: 'desc' },
        select: { revisionNumber: true },
    });
    return revision?.revisionNumber ?? 0;
}
async function nextRevisionNumber(tx, entityType, entityId) {
    const last = await tx.contentRevision.findFirst({
        where: { entityType, entityId },
        orderBy: { revisionNumber: 'desc' },
        select: { revisionNumber: true },
    });
    return (last?.revisionNumber ?? 0) + 1;
}
async function recordRelationshipReview(tx, entityType, entityId, actor, status, reason) {
    if (entityType === 'relationship') {
        await tx.relationshipReviewDecision.create({
            data: { relationshipId: entityId, status, reviewedBy: actor.id, reason },
        });
    }
    else {
        await tx.relationshipReviewDecision.create({
            data: { genealogyEdgeId: entityId, status, reviewedBy: actor.id, reason },
        });
    }
}
async function scriptureReferenceForVerse(tx, verseId, fallback) {
    if (!verseId)
        return fallback;
    const verse = await tx.bibleVerse.findUnique({
        where: { id: verseId },
        include: { book: { select: { name: true } } },
    });
    if (!verse)
        throw new EditorialError('The selected Scripture verse does not exist', 400);
    return `${verse.book.name} ${verse.chapterNumber}:${verse.verseNumber}`;
}
async function assertActiveCharacter(tx, characterId) {
    const character = await tx.biblicalCharacter.findFirst({
        where: { id: characterId, dataStatus: { not: 'archived' } },
        select: { id: true },
    });
    if (!character)
        throw new EditorialError('Referenced character does not exist or is archived', 400);
}
async function assertActiveEvent(tx, eventId) {
    const event = await tx.biblicalEvent.findFirst({
        where: { id: eventId, archivedAt: null },
        select: { id: true },
    });
    if (!event)
        throw new EditorialError('Referenced event does not exist or is archived', 400);
}
async function assertActiveLocation(tx, locationId) {
    const location = await tx.biblicalLocation.findFirst({
        where: { id: locationId, archivedAt: null },
        select: { id: true },
    });
    if (!location)
        throw new EditorialError('Referenced place does not exist or is archived', 400);
}
async function applyValues(tx, entityType, entityId, rawValues, operation, actor, reason) {
    switch (entityType) {
        case 'character': {
            const values = validate('character', rawValues);
            const data = {
                canonicalName: values.canonicalName,
                slug: values.slug,
                description: values.description,
                characterCategory: values.characterCategory,
                biography: values.biography,
                dataStatus: values.dataStatus,
                primaryTranslationId: values.primaryTranslationId,
                editedBy: actor.name,
                editDate: new Date(),
                editReason: reason,
            };
            if (operation === 'CREATE')
                await tx.biblicalCharacter.create({ data: { id: entityId, ...data } });
            else
                await tx.biblicalCharacter.update({ where: { id: entityId }, data });
            return;
        }
        case 'alias': {
            const values = validate('alias', rawValues);
            if (!values.archived)
                await assertActiveCharacter(tx, values.characterId);
            if (values.isPrimary) {
                const conflictingAlias = await tx.characterAlias.findFirst({
                    where: {
                        characterId: values.characterId,
                        isPrimary: true,
                        archivedAt: null,
                        id: { not: entityId },
                    },
                    select: { id: true },
                });
                if (conflictingAlias) {
                    throw new EditorialError('This character already has a primary alias; unset it before assigning another', 409);
                }
            }
            const data = {
                characterId: values.characterId,
                alias: values.alias,
                language: values.language,
                aliasType: values.aliasType,
                sourceReference: values.sourceReference,
                isPrimary: values.isPrimary,
                archivedAt: values.archived ? new Date() : null,
            };
            if (operation === 'CREATE')
                await tx.characterAlias.create({ data: { id: entityId, ...data } });
            else
                await tx.characterAlias.update({ where: { id: entityId }, data });
            return;
        }
        case 'relationship': {
            const values = validate('relationship', rawValues);
            if (!values.archived) {
                await assertActiveCharacter(tx, values.sourceCharacterId);
                await assertActiveCharacter(tx, values.targetCharacterId);
            }
            const verified = operation !== 'RESTORE' && operation !== 'REVERT' && !values.archived && values.evidences.length > 0;
            const status = values.archived ? 'REJECTED' : verified ? 'VERIFIED' : 'PENDING';
            const now = new Date();
            const data = {
                sourceCharacterId: values.sourceCharacterId,
                targetCharacterId: values.targetCharacterId,
                relationshipType: values.relationshipType,
                relationshipDirection: values.relationshipDirection,
                evidenceStatus: values.evidenceStatus,
                reviewStatus: status,
                reviewedBy: status === 'PENDING' ? null : actor.id,
                reviewedAt: status === 'PENDING' ? null : now,
                reviewNote: reason,
                description: values.description,
                confidence: values.confidence,
            };
            if (operation === 'CREATE')
                await tx.characterRelationship.create({ data: { id: entityId, ...data } });
            else
                await tx.characterRelationship.update({ where: { id: entityId }, data });
            const currentEvidence = await tx.relationshipEvidence.findMany({ where: { relationshipId: entityId } });
            for (const evidence of currentEvidence) {
                const retained = values.evidences.some((item) => item.verseId === evidence.verseId && item.evidenceType === evidence.evidenceType);
                if (!retained && evidence.reviewStatus !== 'rejected') {
                    await tx.relationshipEvidence.update({
                        where: { id: evidence.id },
                        data: { reviewStatus: 'rejected' },
                    });
                }
            }
            for (const evidence of values.evidences) {
                const existing = currentEvidence.find((item) => item.verseId === evidence.verseId && item.evidenceType === evidence.evidenceType);
                if (existing) {
                    await tx.relationshipEvidence.update({
                        where: { id: existing.id },
                        data: {
                            supportingNote: evidence.supportingNote,
                            extractionMethod: 'editorial',
                            reviewStatus: verified ? 'approved' : 'pending',
                        },
                    });
                }
                else {
                    await tx.relationshipEvidence.create({
                        data: {
                            relationshipId: entityId,
                            verseId: evidence.verseId,
                            evidenceType: evidence.evidenceType,
                            supportingNote: evidence.supportingNote,
                            extractionMethod: 'editorial',
                            reviewStatus: verified ? 'approved' : 'pending',
                        },
                    });
                }
            }
            if (status !== 'PENDING') {
                await recordRelationshipReview(tx, 'relationship', entityId, actor, status, reason);
            }
            return;
        }
        case 'genealogy': {
            const values = validate('genealogy', rawValues);
            if (!values.archived) {
                await assertActiveCharacter(tx, values.parentId);
                await assertActiveCharacter(tx, values.childId);
                if (values.spouseId)
                    await assertActiveCharacter(tx, values.spouseId);
            }
            const verified = operation !== 'RESTORE' && operation !== 'REVERT' && !values.archived && values.verseId !== null;
            const status = values.archived ? 'REJECTED' : verified ? 'VERIFIED' : 'PENDING';
            const data = {
                parentId: values.parentId,
                childId: values.childId,
                spouseId: values.spouseId,
                sourceType: 'bible_atlas_editorial',
                reviewStatus: status,
                reviewedBy: status === 'PENDING' ? null : actor.id,
                reviewedAt: status === 'PENDING' ? null : new Date(),
                reviewNote: reason,
                verseId: values.verseId,
                generationNumber: values.generationNumber,
                confidence: values.confidence,
                notes: values.notes,
            };
            if (operation === 'CREATE')
                await tx.genealogyEdge.create({ data: { id: entityId, ...data } });
            else
                await tx.genealogyEdge.update({ where: { id: entityId }, data });
            if (status !== 'PENDING') {
                await recordRelationshipReview(tx, 'genealogy', entityId, actor, status, reason);
            }
            return;
        }
        case 'event': {
            const values = validate('event', rawValues);
            const data = {
                name: values.name,
                description: values.description,
                chronologyStart: values.chronologyStart,
                chronologyEnd: values.chronologyEnd,
                chronologyType: values.chronologyType,
                confidence: values.confidence,
                notes: values.notes,
                archivedAt: values.archived ? new Date() : null,
            };
            if (operation === 'CREATE')
                await tx.biblicalEvent.create({ data: { id: entityId, ...data } });
            else
                await tx.biblicalEvent.update({ where: { id: entityId }, data });
            return;
        }
        case 'location': {
            const values = validate('location', rawValues);
            const data = {
                name: values.name,
                description: values.description,
                ancientRegion: values.ancientRegion,
                modernIdentification: values.modernIdentification,
                latitude: values.latitude,
                longitude: values.longitude,
                locationConfidence: values.locationConfidence,
                notes: values.notes,
                archivedAt: values.archived ? new Date() : null,
            };
            if (operation === 'CREATE')
                await tx.biblicalLocation.create({ data: { id: entityId, ...data } });
            else
                await tx.biblicalLocation.update({ where: { id: entityId }, data });
            return;
        }
        case 'eventParticipant': {
            const values = validate('eventParticipant', rawValues);
            if (!values.archived) {
                await assertActiveEvent(tx, values.eventId);
                await assertActiveCharacter(tx, values.characterId);
            }
            const evidenceReference = await scriptureReferenceForVerse(tx, values.verseId, values.evidenceReference);
            const data = {
                eventId: values.eventId,
                characterId: values.characterId,
                role: values.role,
                evidenceReference,
                verseId: values.verseId,
                archivedAt: values.archived ? new Date() : null,
            };
            if (operation === 'CREATE')
                await tx.eventParticipant.create({ data: { id: entityId, ...data } });
            else
                await tx.eventParticipant.update({ where: { id: entityId }, data });
            return;
        }
        case 'eventLocation': {
            const values = validate('eventLocation', rawValues);
            if (!values.archived) {
                await assertActiveEvent(tx, values.eventId);
                await assertActiveLocation(tx, values.locationId);
            }
            const evidenceReference = await scriptureReferenceForVerse(tx, values.verseId, values.evidenceReference);
            const data = {
                eventId: values.eventId,
                locationId: values.locationId,
                evidenceReference,
                verseId: values.verseId,
                archivedAt: values.archived ? new Date() : null,
            };
            if (operation === 'CREATE')
                await tx.eventLocation.create({ data: { id: entityId, ...data } });
            else
                await tx.eventLocation.update({ where: { id: entityId }, data });
        }
    }
}
function revisionOperation(operation) {
    return operation;
}
function sendEditorialError(reply, error) {
    if (error instanceof EditorialError) {
        return reply.code(error.statusCode).send({ error: error.message });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002')
            return reply.code(409).send({ error: 'A conflicting record already exists' });
        if (error.code === 'P2003')
            return reply.code(400).send({ error: 'A referenced record does not exist' });
        if (error.code === 'P2025')
            return reply.code(404).send({ error: 'Content record not found' });
        if (error.code === 'P2034')
            return reply.code(409).send({ error: 'Content changed concurrently; reload and try again' });
    }
    throw error;
}
function canViewRevision(revision, actor) {
    return actor.role === 'ADMIN' || revision.actorUserId === actor.id;
}
function revisionViewQuery() {
    return {
        actor: { select: { id: true, name: true } },
        reviews: {
            orderBy: { createdAt: 'asc' },
            include: { actor: { select: { id: true, name: true } } },
        },
    };
}
async function createRevision(tx, params) {
    const [revisionNumber, baseRevisionNumber] = await Promise.all([
        nextRevisionNumber(tx, params.entityType, params.entityId),
        latestPublishedRevisionNumber(tx, params.entityType, params.entityId),
    ]);
    return tx.contentRevision.create({
        data: {
            entityType: params.entityType,
            entityId: params.entityId,
            revisionNumber,
            baseRevisionNumber,
            operation: params.operation,
            status: params.status,
            previousValues: params.previousValues === null ? Prisma.JsonNull : inputJson(params.previousValues),
            newValues: inputJson(params.newValues),
            changeReason: params.changeReason,
            actorUserId: params.actor.id,
            actorName: params.actor.name,
            revertsRevisionId: params.revertsRevisionId,
        },
    });
}
export async function adminRoutes(fastify) {
    fastify.addHook('onRequest', async (_request, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        reply.header('Pragma', 'no-cache');
    });
    fastify.get('/admin/reference-data', {
        preHandler: requireAuthenticatedUser(editorRoles),
    }, async (_request, reply) => {
        const [characters, books, events, locations] = await Promise.all([
            prisma.biblicalCharacter.findMany({
                where: { dataStatus: { not: 'archived' } },
                select: { id: true, canonicalName: true, slug: true, dataStatus: true },
                orderBy: { canonicalName: 'asc' },
                take: 2000,
            }),
            prisma.bibleBook.findMany({
                where: { translation: { abbreviation: 'WEB' } },
                select: { id: true, name: true, canonicalOrder: true, chapterCount: true },
                orderBy: { canonicalOrder: 'asc' },
            }),
            prisma.biblicalEvent.findMany({
                where: { archivedAt: null },
                select: { id: true, name: true },
                orderBy: { name: 'asc' },
                take: 1000,
            }),
            prisma.biblicalLocation.findMany({
                where: { archivedAt: null },
                select: { id: true, name: true },
                orderBy: { name: 'asc' },
                take: 1000,
            }),
        ]);
        return reply.send({ data: { characters, books, events, locations } });
    });
    fastify.get('/admin/verses/lookup', {
        preHandler: requireAuthenticatedUser(editorRoles),
    }, async (request, reply) => {
        const parsed = verseLookupSchema.safeParse(request.query);
        if (!parsed.success)
            return reply.code(400).send({ error: 'Invalid verse lookup parameters' });
        const verse = await prisma.bibleVerse.findFirst({
            where: {
                bookId: parsed.data.bookId,
                chapterNumber: parsed.data.chapter,
                verseNumber: parsed.data.verse,
                translation: { abbreviation: 'WEB' },
            },
            select: {
                id: true,
                chapterNumber: true,
                verseNumber: true,
                text: true,
                book: { select: { name: true, abbreviation: true } },
            },
        });
        if (!verse)
            return reply.code(404).send({ error: 'Scripture verse not found in the WEB translation' });
        return reply.send({ data: verse });
    });
    fastify.get('/admin/content', {
        preHandler: requireAuthenticatedUser(editorRoles),
    }, async (request, reply) => {
        const parsed = contentQuerySchema.safeParse(request.query);
        if (!parsed.success)
            return reply.code(400).send({ error: 'Invalid content query' });
        const { entityType, q, limit } = parsed.data;
        const contains = q ? { contains: q, mode: 'insensitive' } : undefined;
        let data;
        switch (entityType) {
            case 'character':
                data = (await prisma.biblicalCharacter.findMany({
                    where: { ...(contains ? { canonicalName: contains } : {}) },
                    select: { id: true, canonicalName: true, dataStatus: true },
                    orderBy: { canonicalName: 'asc' },
                    take: limit,
                })).map((row) => ({ id: row.id, label: row.canonicalName, status: row.dataStatus }));
                break;
            case 'alias':
                data = (await prisma.characterAlias.findMany({
                    where: { ...(contains ? { alias: contains } : {}) },
                    select: { id: true, alias: true, archivedAt: true, character: { select: { canonicalName: true } } },
                    orderBy: { alias: 'asc' },
                    take: limit,
                })).map((row) => ({ id: row.id, label: `${row.alias} — ${row.character.canonicalName}`, status: row.archivedAt ? 'archived' : 'active' }));
                break;
            case 'relationship':
                data = (await prisma.characterRelationship.findMany({
                    where: contains ? { relationshipType: contains } : {},
                    include: {
                        sourceCharacter: { select: { canonicalName: true } },
                        targetCharacter: { select: { canonicalName: true } },
                    },
                    orderBy: [{ relationshipType: 'asc' }, { createdAt: 'desc' }],
                    take: limit,
                })).map((row) => ({
                    id: row.id,
                    label: `${row.sourceCharacter.canonicalName} — ${row.relationshipType} → ${row.targetCharacter.canonicalName}`,
                    status: row.reviewStatus,
                }));
                break;
            case 'genealogy':
                data = (await prisma.genealogyEdge.findMany({
                    where: contains ? { sourceType: contains } : {},
                    include: {
                        parent: { select: { canonicalName: true } },
                        child: { select: { canonicalName: true } },
                    },
                    orderBy: [{ sourceType: 'asc' }, { createdAt: 'desc' }],
                    take: limit,
                })).map((row) => ({
                    id: row.id,
                    label: `${row.parent.canonicalName} → ${row.child.canonicalName} (${row.sourceType})`,
                    status: row.reviewStatus,
                }));
                break;
            case 'event':
                data = (await prisma.biblicalEvent.findMany({
                    where: contains ? { name: contains } : {},
                    select: { id: true, name: true, archivedAt: true },
                    orderBy: { name: 'asc' },
                    take: limit,
                })).map((row) => ({ id: row.id, label: row.name, status: row.archivedAt ? 'archived' : 'active' }));
                break;
            case 'location':
                data = (await prisma.biblicalLocation.findMany({
                    where: contains ? { name: contains } : {},
                    select: { id: true, name: true, archivedAt: true },
                    orderBy: { name: 'asc' },
                    take: limit,
                })).map((row) => ({ id: row.id, label: row.name, status: row.archivedAt ? 'archived' : 'active' }));
                break;
            case 'eventParticipant':
                data = (await prisma.eventParticipant.findMany({
                    where: contains ? { role: contains } : {},
                    include: {
                        character: { select: { canonicalName: true } },
                        event: { select: { name: true } },
                    },
                    orderBy: [{ event: { name: 'asc' } }, { role: 'asc' }],
                    take: limit,
                })).map((row) => ({
                    id: row.id,
                    label: `${row.character.canonicalName} · ${row.role} at ${row.event.name}`,
                    status: row.archivedAt ? 'archived' : 'active',
                }));
                break;
            case 'eventLocation':
                data = (await prisma.eventLocation.findMany({
                    where: {},
                    include: {
                        location: { select: { name: true } },
                        event: { select: { name: true } },
                    },
                    orderBy: [{ event: { name: 'asc' } }, { location: { name: 'asc' } }],
                    take: limit,
                })).map((row) => ({
                    id: row.id,
                    label: `${row.event.name} at ${row.location.name}`,
                    status: row.archivedAt ? 'archived' : 'active',
                }));
                break;
        }
        return reply.send({ data });
    });
    fastify.get('/admin/content/:entityType/:id', {
        preHandler: requireAuthenticatedUser(editorRoles),
    }, async (request, reply) => {
        const parsed = z.object({
            entityType: z.enum(entityTypes),
            id: z.string().uuid(),
        }).safeParse(request.params);
        if (!parsed.success)
            return reply.code(400).send({ error: 'Invalid content identifier' });
        const record = await prisma.$transaction((tx) => readEntity(tx, parsed.data.entityType, parsed.data.id));
        if (!record)
            return reply.code(404).send({ error: 'Content record not found' });
        return reply.send({
            data: {
                id: parsed.data.id,
                values: record.values,
                archived: record.archived,
                scriptureReferences: record.scriptureReferences ?? {},
                scriptureReference: record.scriptureReference ?? null,
            },
        });
    });
    fastify.get('/admin/revisions', {
        preHandler: requireAuthenticatedUser(editorRoles),
    }, async (request, reply) => {
        const parsed = listQuerySchema.safeParse(request.query);
        if (!parsed.success)
            return reply.code(400).send({ error: 'Invalid revision query' });
        const actor = request.authUser;
        const where = {
            status: parsed.data.status,
            ...(parsed.data.entityType ? { entityType: parsed.data.entityType } : {}),
            ...(actor.role === 'ADMIN' ? {} : { actorUserId: actor.id }),
        };
        const [items, total] = await Promise.all([
            prisma.contentRevision.findMany({
                where,
                include: revisionViewQuery(),
                orderBy: { createdAt: 'desc' },
                take: parsed.data.limit,
                skip: parsed.data.offset,
            }),
            prisma.contentRevision.count({ where }),
        ]);
        return reply.send({ data: items, meta: { total, limit: parsed.data.limit, offset: parsed.data.offset } });
    });
    fastify.get('/admin/revisions/:id', {
        preHandler: requireAuthenticatedUser(editorRoles),
    }, async (request, reply) => {
        const parsed = z.object({ id: z.string().uuid() }).safeParse(request.params);
        if (!parsed.success)
            return reply.code(400).send({ error: 'Invalid revision identifier' });
        const revision = await prisma.contentRevision.findUnique({
            where: { id: parsed.data.id },
            include: revisionViewQuery(),
        });
        if (!revision || !canViewRevision(revision, request.authUser)) {
            return reply.code(404).send({ error: 'Revision not found' });
        }
        const newValues = revision.newValues;
        const evidenceRows = Array.isArray(newValues.evidences)
            ? newValues.evidences.filter((item) => Boolean(item) && typeof item === 'object')
            : [];
        const verseIds = new Set();
        for (const evidence of evidenceRows) {
            if (typeof evidence.verseId === 'string')
                verseIds.add(evidence.verseId);
        }
        if (typeof newValues.verseId === 'string')
            verseIds.add(newValues.verseId);
        const verses = verseIds.size
            ? await prisma.bibleVerse.findMany({
                where: { id: { in: [...verseIds] } },
                select: {
                    id: true,
                    chapterNumber: true,
                    verseNumber: true,
                    text: true,
                    book: { select: { name: true } },
                },
            })
            : [];
        const verseById = new Map(verses.map((verse) => [verse.id, verse]));
        let scriptureEvidence;
        if (revision.entityType === 'relationship') {
            scriptureEvidence = evidenceRows.flatMap((evidence) => {
                const verse = typeof evidence.verseId === 'string' ? verseById.get(evidence.verseId) : undefined;
                if (!verse)
                    return [];
                return [{
                        verseId: verse.id,
                        reference: `${verse.book.name} ${verse.chapterNumber}:${verse.verseNumber}`,
                        text: verse.text,
                        evidenceType: typeof evidence.evidenceType === 'string' ? evidence.evidenceType : '',
                        supportingNote: typeof evidence.supportingNote === 'string' ? evidence.supportingNote : null,
                    }];
            });
        }
        else {
            const verse = typeof newValues.verseId === 'string' ? verseById.get(newValues.verseId) : undefined;
            scriptureEvidence = verse ? [{
                    verseId: verse.id,
                    reference: `${verse.book.name} ${verse.chapterNumber}:${verse.verseNumber}`,
                    text: verse.text,
                    evidenceType: revision.entityType,
                    supportingNote: null,
                }] : [];
        }
        return reply.send({ data: { ...revision, scriptureEvidence } });
    });
    fastify.post('/admin/changes', {
        preHandler: [requireAuthenticatedUser(editorRoles), requireTrustedOrigin],
    }, async (request, reply) => {
        const parsed = changeSchema.safeParse(request.body);
        if (!parsed.success)
            return reply.code(400).send({ error: 'Invalid editorial change', details: parsed.error.flatten() });
        const actor = request.authUser;
        const entityId = parsed.data.entityId ?? randomUUID();
        try {
            const revision = await prisma.$transaction(async (tx) => {
                const current = parsed.data.operation === 'CREATE'
                    ? await readEntity(tx, parsed.data.entityType, entityId)
                    : await readEntity(tx, parsed.data.entityType, entityId);
                const nextValues = makeNextValues(parsed.data.entityType, parsed.data.operation, parsed.data.values, current, actor.role);
                if (parsed.data.operation === 'RESTORE' && parsed.data.entityType === 'character') {
                    const archiveRevision = await tx.contentRevision.findFirst({
                        where: {
                            entityType: 'character',
                            entityId,
                            operation: 'ARCHIVE',
                            status: 'PUBLISHED',
                        },
                        orderBy: { revisionNumber: 'desc' },
                        select: { previousValues: true },
                    });
                    if (archiveRevision?.previousValues && typeof archiveRevision.previousValues === 'object' && !Array.isArray(archiveRevision.previousValues)) {
                        const previousStatus = archiveRevision.previousValues.dataStatus;
                        if (typeof previousStatus === 'string' && statusValues.includes(previousStatus) && previousStatus !== 'archived') {
                            nextValues.dataStatus = previousStatus;
                        }
                    }
                }
                const status = actor.role === 'ADMIN' ? 'PUBLISHED' : 'PENDING';
                const created = await createRevision(tx, {
                    entityType: parsed.data.entityType,
                    entityId,
                    operation: revisionOperation(parsed.data.operation),
                    status,
                    previousValues: current?.values ?? null,
                    newValues: nextValues,
                    changeReason: parsed.data.changeReason,
                    actor,
                });
                if (status === 'PUBLISHED') {
                    await applyValues(tx, parsed.data.entityType, entityId, nextValues, parsed.data.operation, actor, parsed.data.changeReason);
                }
                return created;
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
            return reply.code(201).send({ data: revision });
        }
        catch (error) {
            return sendEditorialError(reply, error);
        }
    });
    fastify.post('/admin/revisions/:id/approve', {
        preHandler: [requireAuthenticatedUser(['ADMIN']), requireTrustedOrigin],
    }, async (request, reply) => {
        const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
        const body = reviewSchema.safeParse(request.body ?? {});
        if (!params.success || !body.success)
            return reply.code(400).send({ error: 'Invalid approval request' });
        const actor = request.authUser;
        try {
            const revision = await prisma.$transaction(async (tx) => {
                const pending = await tx.contentRevision.findUnique({ where: { id: params.data.id } });
                if (!pending)
                    throw new EditorialError('Revision not found', 404);
                if (pending.status !== 'PENDING')
                    throw new EditorialError('Only pending revisions can be approved', 409);
                const latestPublished = await latestPublishedRevisionNumber(tx, pending.entityType, pending.entityId);
                if (latestPublished !== pending.baseRevisionNumber) {
                    throw new EditorialError('This proposal is based on outdated content; reject it and submit a new revision', 409);
                }
                const entityType = entityTypes.find((value) => value === pending.entityType);
                if (!entityType)
                    throw new EditorialError('Unsupported revision entity type', 400);
                const current = await readEntity(tx, entityType, pending.entityId);
                if (stableJson(current?.values ?? null) !== stableJson(pending.previousValues ?? null)) {
                    throw new EditorialError('The underlying content changed after this proposal was submitted', 409);
                }
                const values = pending.newValues;
                const operation = (() => {
                    switch (pending.operation) {
                        case 'CREATE':
                        case 'UPDATE':
                        case 'ARCHIVE':
                        case 'RESTORE':
                        case 'REVERT':
                            return pending.operation;
                        default:
                            throw new EditorialError('Unsupported revision operation', 400);
                    }
                })();
                await applyValues(tx, entityType, pending.entityId, values, operation, actor, pending.changeReason);
                const updated = await tx.contentRevision.update({
                    where: { id: pending.id },
                    data: { status: 'PUBLISHED' },
                });
                await tx.contentReviewDecision.create({
                    data: {
                        revisionId: pending.id,
                        decision: 'APPROVE',
                        actorUserId: actor.id,
                        actorName: actor.name,
                        note: body.data.note,
                    },
                });
                return updated;
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
            return reply.send({ data: revision });
        }
        catch (error) {
            return sendEditorialError(reply, error);
        }
    });
    fastify.post('/admin/revisions/:id/reject', {
        preHandler: [requireAuthenticatedUser(['ADMIN']), requireTrustedOrigin],
    }, async (request, reply) => {
        const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
        const body = reviewSchema.safeParse(request.body ?? {});
        if (!params.success || !body.success)
            return reply.code(400).send({ error: 'Invalid rejection request' });
        const actor = request.authUser;
        try {
            const revision = await prisma.$transaction(async (tx) => {
                const pending = await tx.contentRevision.findUnique({ where: { id: params.data.id } });
                if (!pending)
                    throw new EditorialError('Revision not found', 404);
                if (pending.status !== 'PENDING')
                    throw new EditorialError('Only pending revisions can be rejected', 409);
                const claimed = await tx.contentRevision.updateMany({
                    where: { id: pending.id, status: 'PENDING' },
                    data: { status: 'REJECTED' },
                });
                if (claimed.count !== 1)
                    throw new EditorialError('Only pending revisions can be rejected', 409);
                await tx.contentReviewDecision.create({
                    data: {
                        revisionId: pending.id,
                        decision: 'REJECT',
                        actorUserId: actor.id,
                        actorName: actor.name,
                        note: body.data.note,
                    },
                });
                return tx.contentRevision.findUniqueOrThrow({ where: { id: pending.id } });
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
            return reply.send({ data: revision });
        }
        catch (error) {
            return sendEditorialError(reply, error);
        }
    });
    fastify.post('/admin/revisions/:id/revert', {
        preHandler: [requireAuthenticatedUser(['ADMIN']), requireTrustedOrigin],
    }, async (request, reply) => {
        const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
        const body = z.object({ changeReason: z.string().trim().min(8).max(2000) }).safeParse(request.body);
        if (!params.success || !body.success)
            return reply.code(400).send({ error: 'A revision and reason are required to revert content' });
        const actor = request.authUser;
        try {
            const revision = await prisma.$transaction(async (tx) => {
                const target = await tx.contentRevision.findUnique({ where: { id: params.data.id } });
                if (!target || target.status !== 'PUBLISHED')
                    throw new EditorialError('Published revision not found', 404);
                if (!entityTypes.some((type) => type === target.entityType))
                    throw new EditorialError('Unsupported revision entity type', 400);
                const entityType = target.entityType;
                const current = await readEntity(tx, entityType, target.entityId);
                if (!current)
                    throw new EditorialError('Content record not found', 404);
                const priorValues = target.previousValues;
                const nextValues = priorValues && typeof priorValues === 'object' && !Array.isArray(priorValues)
                    ? priorValues
                    : makeNextValues(entityType, 'ARCHIVE', {}, current, 'ADMIN');
                const created = await createRevision(tx, {
                    entityType,
                    entityId: target.entityId,
                    operation: 'REVERT',
                    status: 'PUBLISHED',
                    previousValues: current.values,
                    newValues: nextValues,
                    changeReason: body.data.changeReason,
                    actor,
                    revertsRevisionId: target.id,
                });
                await applyValues(tx, entityType, target.entityId, nextValues, 'REVERT', actor, body.data.changeReason);
                return created;
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
            return reply.code(201).send({ data: revision });
        }
        catch (error) {
            return sendEditorialError(reply, error);
        }
    });
    fastify.get('/admin/users', {
        preHandler: requireAuthenticatedUser(['ADMIN']),
    }, async (request, reply) => {
        const parsed = userQuerySchema.safeParse(request.query);
        if (!parsed.success)
            return reply.code(400).send({ error: 'Invalid user query' });
        const where = parsed.data.q
            ? { OR: [
                    { name: { contains: parsed.data.q, mode: 'insensitive' } },
                    { email: { contains: parsed.data.q, mode: 'insensitive' } },
                ] }
            : {};
        const [users, total] = await Promise.all([
            prisma.user.findMany({
                where,
                select: { id: true, name: true, email: true, role: true, isActive: true, emailVerified: true, createdAt: true },
                orderBy: { createdAt: 'desc' },
                take: parsed.data.limit,
                skip: parsed.data.offset,
            }),
            prisma.user.count({ where }),
        ]);
        return reply.send({ data: users, meta: { total, limit: parsed.data.limit, offset: parsed.data.offset } });
    });
    fastify.patch('/admin/users/:id', {
        preHandler: [requireAuthenticatedUser(['ADMIN']), requireTrustedOrigin],
    }, async (request, reply) => {
        const params = z.object({ id: z.string().min(1).max(200) }).safeParse(request.params);
        const body = updateUserSchema.safeParse(request.body);
        if (!params.success || !body.success)
            return reply.code(400).send({ error: 'Invalid user update' });
        const actor = request.authUser;
        try {
            const user = await prisma.$transaction(async (tx) => {
                const current = await tx.user.findUnique({
                    where: { id: params.data.id },
                    select: { id: true, name: true, email: true, role: true, isActive: true, emailVerified: true },
                });
                if (!current)
                    throw new EditorialError('User not found', 404);
                const role = body.data.role ?? current.role;
                const isActive = body.data.isActive ?? current.isActive;
                if (role === current.role && isActive === current.isActive) {
                    throw new EditorialError('No account changes were provided', 400);
                }
                if (role !== current.role && role !== 'USER' && (!current.emailVerified || !isActive)) {
                    throw new EditorialError('Only active, verified users may receive editor or administrator roles', 400);
                }
                if (current.id === actor.id && (role !== 'ADMIN' || !isActive)) {
                    throw new EditorialError('You cannot remove your own administrator access or deactivate your account', 409);
                }
                if (current.role === 'ADMIN' && current.isActive && (role !== 'ADMIN' || !isActive)) {
                    const adminCount = await tx.user.count({ where: { role: 'ADMIN', isActive: true } });
                    if (adminCount <= 1)
                        throw new EditorialError('At least one active administrator must remain', 409);
                }
                const updated = await tx.user.update({
                    where: { id: current.id },
                    data: { role, isActive },
                    select: { id: true, name: true, email: true, role: true, isActive: true, emailVerified: true, createdAt: true },
                });
                if (!isActive)
                    await tx.session.deleteMany({ where: { userId: current.id } });
                const revisionOperation = !isActive
                    ? 'DEACTIVATE'
                    : !current.isActive
                        ? 'REACTIVATE'
                        : 'ROLE_CHANGE';
                await createRevision(tx, {
                    entityType: 'user',
                    entityId: current.id,
                    operation: revisionOperation,
                    status: 'PUBLISHED',
                    previousValues: current,
                    newValues: updated,
                    changeReason: body.data.changeReason,
                    actor,
                });
                return updated;
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
            return reply.send({ data: user });
        }
        catch (error) {
            return sendEditorialError(reply, error);
        }
    });
}
//# sourceMappingURL=admin.js.map