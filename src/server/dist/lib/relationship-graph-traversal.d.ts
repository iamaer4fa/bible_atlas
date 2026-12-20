export interface RelationshipGraphCharacter {
    id: string;
}
export interface RelationshipGraphRecord<Character extends RelationshipGraphCharacter> {
    id: string;
    sourceCharacter: Character;
    targetCharacter: Character;
}
export declare function traverseRelationshipGraph<Character extends RelationshipGraphCharacter, Node extends RelationshipGraphCharacter, Edge extends {
    id: string;
}, Relationship extends RelationshipGraphRecord<Character>>(center: Character, maxDepth: number, limit: number, fetchRelationships: (characterId: string) => Promise<Relationship[]>, mapNode: (character: Character, central: boolean) => Node, mapEdge: (relationship: Relationship, expandedCharacterId: string) => Edge): Promise<{
    nodes: Node[];
    edges: Edge[];
}>;
//# sourceMappingURL=relationship-graph-traversal.d.ts.map