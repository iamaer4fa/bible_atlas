export interface RelationshipGraphCharacter {
  id: string;
}

export interface RelationshipGraphRecord<Character extends RelationshipGraphCharacter> {
  id: string;
  sourceCharacter: Character;
  targetCharacter: Character;
}

export async function traverseRelationshipGraph<
  Character extends RelationshipGraphCharacter,
  Node extends RelationshipGraphCharacter,
  Edge extends { id: string },
  Relationship extends RelationshipGraphRecord<Character>,
>(
  center: Character,
  maxDepth: number,
  limit: number,
  fetchRelationships: (characterId: string) => Promise<Relationship[]>,
  mapNode: (character: Character, central: boolean) => Node,
  mapEdge: (relationship: Relationship, expandedCharacterId: string) => Edge,
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  const nodes = new Map<string, Node>([[center.id, mapNode(center, true)]]);
  const edges = new Map<string, Edge>();
  const visitedNodes = new Set([center.id]);
  let currentLevel = [center.id];

  for (let depth = 0; depth < maxDepth && currentLevel.length > 0 && edges.size < limit; depth++) {
    const nextLevel: string[] = [];

    for (const characterId of currentLevel) {
      if (edges.size >= limit) break;

      const relationships = await fetchRelationships(characterId);
      for (const relationship of relationships) {
        if (edges.size >= limit) break;
        if (!edges.has(relationship.id)) {
          edges.set(relationship.id, mapEdge(relationship, characterId));
        }

        for (const character of [relationship.sourceCharacter, relationship.targetCharacter]) {
          if (!nodes.has(character.id)) nodes.set(character.id, mapNode(character, false));
          if (!visitedNodes.has(character.id)) {
            visitedNodes.add(character.id);
            nextLevel.push(character.id);
          }
        }
      }
    }

    currentLevel = nextLevel;
  }

  return { nodes: [...nodes.values()], edges: [...edges.values()] };
}
