export interface GenealogyCharacterNode {
    id: string;
    name: string;
    slug: string;
    type: string;
}
export interface GenealogyTraversalEdge {
    id: string;
    parentId: string;
    childId: string;
    sourceType: string;
    reviewStatus: string;
    verseRef: string | null;
    parent: GenealogyCharacterNode;
    child: GenealogyCharacterNode;
    spouse: {
        id: string;
        name: string;
        slug: string;
    } | null;
}
export interface GenealogyTreeNode extends GenealogyCharacterNode {
    generation: number;
    root?: boolean;
}
export interface GenealogyTreeEdge {
    id: string;
    source: string;
    target: string;
    type: 'parent' | 'child';
    sourceType: string;
    generation: number;
    verseRef: string | null;
    reviewStatus: string;
    spouse: {
        id: string;
        name: string;
    } | null;
}
export declare function traverseGenealogyTree(root: GenealogyCharacterNode, sourceEdges: GenealogyTraversalEdge[], direction: 'ancestors' | 'descendants' | 'both', maxDepth: number, includeSpouses?: boolean): {
    nodes: GenealogyTreeNode[];
    edges: GenealogyTreeEdge[];
};
//# sourceMappingURL=genealogy-traversal.d.ts.map