import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

const relationshipData: Record<string, any> = {
  adam: {
    name: 'Adam',
    slug: 'adam',
    nodes: [
      { id: 'adam', name: 'Adam', type: 'human', central: true },
      { id: 'eve', name: 'Eve', type: 'human', relationship: 'spouse' },
      { id: 'cain', name: 'Cain', type: 'human', relationship: 'child' },
      { id: 'abel', name: 'Abel', type: 'human', relationship: 'child' },
      { id: 'seth', name: 'Seth', type: 'human', relationship: 'child' },
      { id: 'god', name: 'God', type: 'divine', relationship: 'creator' },
    ],
    edges: [
      { source: 'adam', target: 'eve', type: 'spouse', evidence: 'Genesis 2:21–24' },
      { source: 'adam', target: 'cain', type: 'parent', evidence: 'Genesis 4:1' },
      { source: 'adam', target: 'abel', type: 'parent', evidence: 'Genesis 4:2' },
      { source: 'adam', target: 'seth', type: 'parent', evidence: 'Genesis 4:25' },
      { source: 'god', target: 'adam', type: 'creator', evidence: 'Genesis 1:26–27; 2:7' },
    ],
  },
};

export function RelationshipMapPage() {
  const { slug } = useParams<{ slug: string }>();
  const data = relationshipData[slug || 'adam'] || relationshipData.adam;
  const [filter, setFilter] = useState<'all' | 'family' | 'other'>('all');

  const filteredEdges = data.edges.filter((e: any) => {
    if (filter === 'all') return true;
    if (filter === 'family') return ['spouse', 'parent', 'child', 'sibling'].includes(e.type);
    return !['spouse', 'parent', 'child', 'sibling'].includes(e.type);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex gap-2 text-sm text-stone-500 mb-2" aria-label="Breadcrumb">
            <Link to="/characters" className="hover:text-stone-700">Characters</Link>
            <span>/</span>
            <Link to={`/characters/${data.slug}`} className="hover:text-stone-700">{data.name}</Link>
            <span>/</span>
            <span className="text-stone-900 font-medium">Relationships</span>
          </nav>
          <h1 className="text-3xl font-serif font-bold text-stone-900">Relationship Map</h1>
          <p className="text-stone-600 mt-1">Visualize connections between {data.name} and other biblical characters</p>
        </div>
        <Link to={`/characters/${data.slug}`}>
          <Button variant="outline">Back to Profile</Button>
        </Link>
      </div>

      {/* Graph Visualization Placeholder */}
      <Card className="min-h-[500px]">
        <CardContent className="h-full flex items-center justify-center">
          <div className="text-center p-8">
            <div className="w-24 h-24 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
              <svg className="w-12 h-12 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-stone-900 mb-2">Interactive Graph Coming Soon</h3>
            <p className="text-stone-600 mb-6 max-w-md mx-auto">
              This will display a Cytoscape.js-powered interactive graph with zoom, pan, expand/collapse,
              and clickable nodes/edges showing biblical evidence.
            </p>
            <div className="space-y-2 max-w-md mx-auto text-left">
              <p className="text-sm text-stone-500"><strong>Planned features:</strong></p>
              <ul className="text-sm text-stone-600 space-y-1 list-disc list-inside">
                <li>Zoom, pan, and touch gestures</li>
                <li>Filter by relationship type (family, encounter, authority, etc.)</li>
                <li>Expand/collapse connected characters</li>
                <li>Click node → open character profile</li>
                <li>Click edge → show biblical evidence</li>
                <li>Search for connected characters</li>
                <li>Mobile-responsive with text alternative</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Relationships List */}
      <Card>
        <CardHeader>
          <CardTitle>Relationships ({filteredEdges.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Button variant={filter === 'all' ? 'primary' : 'outline'} size="sm" onClick={() => setFilter('all')}>All</Button>
            <Button variant={filter === 'family' ? 'primary' : 'outline'} size="sm" onClick={() => setFilter('family')}>Family</Button>
            <Button variant={filter === 'other' ? 'primary' : 'outline'} size="sm" onClick={() => setFilter('other')}>Other</Button>
          </div>
          <div className="space-y-3">
            {filteredEdges.map((edge: any, i: number) => (
              <div key={i} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-stone-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge variant="primary">{edge.type}</Badge>
                  <div>
                    <Link to={`/characters/${edge.source}`} className="font-medium text-stone-900 hover:text-primary-600">
                      {data.nodes.find((n: any) => n.id === edge.source)?.name || edge.source}
                    </Link>
                    <span className="mx-2 text-stone-400">→</span>
                    <Link to={`/characters/${edge.target}`} className="font-medium text-stone-900 hover:text-primary-600">
                      {data.nodes.find((n: any) => n.id === edge.target)?.name || edge.target}
                    </Link>
                  </div>
                </div>
                <Badge variant="outline" size="sm">{edge.evidence}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Connected Characters */}
      <Card>
        <CardHeader>
          <CardTitle>Connected Characters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.nodes.filter((n: any) => !n.central).map((node: any) => (
              <Link key={node.id} to={`/characters/${node.id}`} className="block">
                <div className="p-4 bg-stone-50 rounded-lg hover:bg-stone-100 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-stone-900">{node.name}</h4>
                    <Badge variant={node.type === 'divine' ? 'warning' : 'primary'} size="sm">{node.type}</Badge>
                  </div>
                  <p className="text-sm text-stone-600">{node.relationship || 'Connected'}</p>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}