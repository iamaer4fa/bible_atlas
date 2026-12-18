export interface BibleTranslation {
    id: string;
    name: string;
    abbreviation: string;
    language: string;
    license: string;
    copyrightNotice: string | null;
    sourceUri: string | null;
    importVersion: string | null;
    createdAt: Date;
    updatedAt: Date;
}
export interface BibleBook {
    id: string;
    translationId: string;
    canonicalOrder: number;
    name: string;
    testament: 'OT' | 'NT';
    chapterCount: number;
    canonProfile: string;
    abbreviation: string | null;
    createdAt: Date;
}
export interface BibleVerse {
    id: string;
    translationId: string;
    bookId: string;
    chapterNumber: number;
    verseNumber: number;
    text: string;
    formattedHtml: string | null;
    sourceMetadata: Record<string, any> | null;
    createdAt: Date;
}
export interface BiblicalCharacter {
    id: string;
    canonicalName: string;
    slug: string;
    description: string | null;
    characterCategory: 'human' | 'divine' | 'angelic' | 'group' | 'symbolic';
    biography: string | null;
    dataStatus: 'draft' | 'verified' | 'disputed' | 'merged';
    primaryTranslationId: string | null;
    createdAt: Date;
    updatedAt: Date;
}
export interface CharacterAlias {
    id: string;
    characterId: string;
    alias: string;
    language: string;
    aliasType: 'birth_name' | 'later_name' | 'title' | 'epithet' | 'transliteration' | 'variant_spelling';
    sourceReference: string | null;
    isPrimary: boolean;
    createdAt: Date;
}
export interface CharacterMention {
    id: string;
    characterId: string;
    verseId: string;
    surfaceForm: string;
    mentionType: 'explicit_name' | 'verified_alias' | 'contextual_reference' | 'interpretive_allusion';
    confidence: number;
    extractionMethod: 'manual' | 'rule_based' | 'ai_assisted' | 'hybrid';
    reviewStatus: 'pending' | 'approved' | 'rejected' | 'needs_review';
    notes: string | null;
    createdAt: Date;
    reviewedAt: Date | null;
    reviewedBy: string | null;
}
export interface CharacterRelationship {
    id: string;
    sourceCharacterId: string;
    targetCharacterId: string;
    relationshipType: string;
    relationshipDirection: 'unidirectional' | 'bidirectional';
    evidenceStatus: 'proposed' | 'verified' | 'disputed' | 'rejected';
    description: string | null;
    confidence: number;
    createdAt: Date;
    updatedAt: Date;
}
export interface RelationshipEvidence {
    id: string;
    relationshipId: string;
    verseId: string;
    evidenceType: 'explicit_statement' | 'narrative_implication' | 'genealogical_record' | 'title_reference' | 'dialogue';
    supportingNote: string | null;
    extractionMethod: 'manual' | 'rule_based' | 'ai_assisted';
    reviewStatus: 'pending' | 'approved' | 'rejected';
    createdAt: Date;
}
export interface GenealogyEdge {
    id: string;
    parentId: string;
    childId: string;
    spouseId: string | null;
    sourceType: string;
    verseId: string;
    generationNumber: number | null;
    confidence: number;
    notes: string | null;
    createdAt: Date;
}
export interface BiblicalEvent {
    id: string;
    name: string;
    description: string | null;
    chronologyStart: number | null;
    chronologyEnd: number | null;
    chronologyType: string | null;
    confidence: number;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
}
export interface EventParticipant {
    id: string;
    eventId: string;
    characterId: string;
    role: 'primary' | 'secondary' | 'witness' | 'antagonist' | 'narrator';
    evidenceReference: string | null;
    createdAt: Date;
}
export interface BiblicalLocation {
    id: string;
    name: string;
    description: string | null;
    ancientRegion: string | null;
    modernIdentification: string | null;
    latitude: number | null;
    longitude: number | null;
    locationConfidence: string | null;
    notes: string | null;
    createdAt: Date;
}
export interface EventLocation {
    id: string;
    eventId: string;
    locationId: string;
    evidenceReference: string | null;
    createdAt: Date;
}
export interface AIGeneratedContent {
    id: string;
    contentType: 'biography' | 'summary' | 'explanation' | 'relationship_description';
    entityType: 'character' | 'event' | 'relationship' | 'location';
    entityId: string;
    content: string;
    supportingVerseIds: string[];
    modelName: string;
    modelVersion: string | null;
    promptTemplate: string | null;
    generationTimestamp: Date;
    reviewStatus: 'pending' | 'approved' | 'rejected' | 'edited';
    humanEditor: string | null;
    reviewNotes: string | null;
    createdAt: Date;
}
export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        total: number;
        limit: number;
        offset: number;
        hasMore: boolean;
    };
}
export interface ApiError {
    error: string;
    message: string;
    statusCode: number;
    details?: any;
}
export interface GraphNode {
    id: string;
    label: string;
    type: string;
    slug?: string;
    generation?: number;
    central?: boolean;
    root?: boolean;
}
export interface GraphEdge {
    id: string;
    source: string;
    target: string;
    type: string;
    direction?: 'outgoing' | 'incoming';
    evidence?: {
        ref: string;
        text: string;
    } | null;
    sourceType?: string;
    generation?: number;
    spouse?: {
        id: string;
        name: string;
    } | null;
}
export interface GenealogyNode extends GraphNode {
    generation: number;
    spouseId?: string;
}
export interface GenealogyPath {
    generation: number;
    parent: {
        id: string;
        name: string;
        slug: string;
    };
    verseRef: string | null;
}
export interface SearchResult {
    id: string;
    type: 'verse' | 'character' | 'book';
    title: string;
    snippet: string;
    reference?: string;
    relevance: number;
}
//# sourceMappingURL=index.d.ts.map