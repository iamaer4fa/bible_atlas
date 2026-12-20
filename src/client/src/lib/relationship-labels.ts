const relationshipLabels: Record<string, string> = {
  begotten_son: 'Begotten Son',
};

export function formatRelationshipType(type: string): string {
  return relationshipLabels[type] ?? type.replace(/_/g, ' ');
}
