export type PassageMappingStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'DISPUTED' | 'UNMAPPED';
export type PassageResolutionStatus = 'RESOLVED' | 'PENDING' | 'AMBIGUOUS' | 'UNMAPPED';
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
export declare function resolvePassage(mapping: PassageBookMappingInput | null, verses: PassageVerseInput[]): PassageResolution;
//# sourceMappingURL=study-passage.d.ts.map