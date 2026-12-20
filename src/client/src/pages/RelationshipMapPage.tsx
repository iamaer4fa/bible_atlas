import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import cytoscape, { EdgeSingular, NodeSingular } from 'cytoscape';
import dagre from 'cytoscape-dagre';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { bibleApi, RelationshipGraphData } from '../lib/api';
import { formatRelationshipType } from '../lib/relationship-labels';

cytoscape.use(dagre);

type GraphLayout = 'dagre' | 'circle' | 'grid';
type NodeShape = 'rectangle' | 'circle';

const relationshipColors: Record<string, string> = {
  spouse: '#db2777',
  parent: '#2563eb',
  child: '#2563eb',
  sibling: '#16a34a',
  creator: '#d97706',
  created: '#d97706',
  begotten_son: '#7c3aed',
  ancestor: '#7c3aed',
  descendant: '#7c3aed',
  adoptive_father: '#0284c7',
  mother: '#db2777',
  protege: '#0891b2',
  delegate: '#0891b2',
  companion: '#0891b2',
  enemy: '#dc2626',
  reports_to: '#64748b',
  covenant_partner: '#ea580c',
};

export function RelationshipMapPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [graphData, setGraphData] = useState<RelationshipGraphData | null>(null);
  const [depth, setDepth] = useState(1);
  const [layout, setLayout] = useState<GraphLayout>('dagre');
  const [nodeShape, setNodeShape] = useState<NodeShape>('rectangle');
  const [visibleTypes, setVisibleTypes] = useState<Set<string>>(new Set());
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;

    let cancelled = false;
    async function loadGraph() {
      try {
        setLoading(true);
        setError(null);
        setGraphData(null);
        setSelectedEdgeId(null);
        const characterResponse = await bibleApi.getCharacter(slug!);
        const graphResponse = await bibleApi.getRelationshipGraph({
          center: characterResponse.data.id,
          depth,
        });
        if (cancelled) return;

        const graph = graphResponse.data;
        setGraphData(graph);
        setVisibleTypes(new Set(graph.edges.map((edge) => edge.type)));
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load relationship map');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadGraph();
    return () => {
      cancelled = true;
    };
  }, [depth, slug]);

  const relationshipTypes = useMemo(
    () => [...new Set(graphData?.edges.map((edge) => edge.type) ?? [])].sort(),
    [graphData],
  );
  const visibleEdges = useMemo(
    () => graphData?.edges.filter((edge) => visibleTypes.has(edge.type)) ?? [],
    [graphData, visibleTypes],
  );
  const selectedEdge = visibleEdges.find((edge) => edge.id === selectedEdgeId) ?? null;

  useEffect(() => {
    if (!containerRef.current || !graphData) return;

    cyRef.current?.destroy();
    const visibleNodeIds = new Set<string>([graphData.center.id]);
    visibleEdges.forEach((edge) => {
      visibleNodeIds.add(edge.source);
      visibleNodeIds.add(edge.target);
    });
    const nodeScale = Math.max(
      0.68,
      1 - (depth - 1) * 0.08 - Math.max(0, visibleNodeIds.size - 4) * 0.02,
    );
    const nodeWidth = Math.round(180 * nodeScale);
    const nodeHeight = nodeShape === 'circle'
      ? nodeWidth
      : Math.max(76, Math.round(84 * nodeScale));
    const visibleNodes = graphData.nodes.filter((node) => visibleNodeIds.has(node.id));
    const godNode = visibleNodes.find((node) => node.slug === 'god');
    const godLayoutConstraints = layout === 'dagre' && godNode
      ? visibleNodes
        .filter((node) => node.id !== godNode.id)
        .map((node) => ({
          data: {
            id: `god-layout-${node.id}`,
            source: godNode.id,
            target: node.id,
            label: '',
            layoutConstraint: true,
          },
        }))
      : [];

    const cy = cytoscape({
      container: containerRef.current,
      elements: [
        ...visibleNodes
          .map((node) => ({
            data: {
              id: node.id,
              label: node.slug === 'god'
                ? '✦ God'
                : node.slug === 'jesus'
                  ? '✝ Jesus Christ'
                  : node.label,
              type: node.type,
              slug: node.slug,
              central: node.central ?? false,
            },
          })),
        ...visibleEdges.map((edge) => ({
          data: {
            id: edge.id,
            source: edge.source,
            target: edge.target,
            type: edge.type,
            label: formatRelationshipType(edge.type),
            evidence: edge.evidence,
          },
        })),
        ...godLayoutConstraints,
      ],
      style: [
        {
          selector: 'node',
          style: {
            label: 'data(label)',
            shape: nodeShape === 'circle' ? 'ellipse' : 'rectangle',
            width: `${nodeWidth}px`,
            height: `${nodeHeight}px`,
            padding: '8px',
            'text-wrap': 'wrap',
            'text-max-width': `${Math.round(nodeWidth * (nodeShape === 'circle' ? 0.76 : 0.88))}px`,
            'text-valign': 'center',
            'text-halign': 'center',
            'font-size': `${Math.max(16, Math.round(18 * nodeScale))}px`,
            'font-weight': 600,
            color: '#1c1917',
            'background-color': (node: NodeSingular) => {
              if (node.data('slug') === 'god') return '#fef3c7';
              if (node.data('slug') === 'jesus') return '#ede9fe';
              return node.data('central') ? '#dbeafe' : '#fafaf9';
            },
            'border-width': (node: NodeSingular) => (
              node.data('slug') === 'god' || node.data('slug') === 'jesus'
                ? '4px'
                : node.data('central') ? '3px' : '1px'
            ),
            'border-color': (node: NodeSingular) => {
              if (node.data('slug') === 'god') return '#d97706';
              if (node.data('slug') === 'jesus') return '#7c3aed';
              return node.data('central') ? '#2563eb' : '#d6d3d1';
            },
            'border-style': (node: NodeSingular) => (
              node.data('slug') === 'god' || node.data('slug') === 'jesus' ? 'double' : 'solid'
            ),
            'text-outline-width': '2px',
            'text-outline-color': '#ffffff',
            'z-index': (node: NodeSingular) => (
              node.data('slug') === 'god' || node.data('slug') === 'jesus'
                ? 20
                : node.data('central') ? 10 : 1
            ),
          },
        },
        {
          selector: 'edge[layoutConstraint]',
          style: {
            width: 0,
            opacity: 0,
            'target-arrow-shape': 'none',
            label: '',
          },
        },
        {
          selector: 'edge',
          style: {
            width: '2px',
            'line-color': (edge: EdgeSingular) => relationshipColors[edge.data('type')] ?? '#78716c',
            'target-arrow-shape': 'triangle',
            'target-arrow-color': (edge: EdgeSingular) => relationshipColors[edge.data('type')] ?? '#78716c',
            'curve-style': 'bezier',
            label: 'data(label)',
            'font-size': '14px',
            color: '#44403c',
            'text-background-opacity': 1,
            'text-background-color': '#ffffff',
            'text-background-padding': '4px',
            'text-outline-width': '1px',
            'text-outline-color': '#ffffff',
          },
        },
        {
          selector: ':selected',
          style: {
            'border-width': '3px',
            'border-color': '#1d4ed8',
            'line-color': '#1d4ed8',
            'target-arrow-color': '#1d4ed8',
          },
        },
      ],
      layout: {
        name: layout,
        animate: false,
        fit: true,
        padding: 48,
        ...(layout === 'dagre' && {
          rankDir: 'TB',
          rankSep: 80 + depth * 18,
          nodeSep: 70 + depth * 12,
          edgeSep: 28,
        }),
        ...(layout === 'circle' && {
          avoidOverlap: true,
          nodeDimensionsIncludeLabels: true,
          spacingFactor: 1.4 + depth * 0.15,
        }),
        ...(layout === 'grid' && {
          avoidOverlap: true,
          avoidOverlapPadding: Math.round(nodeWidth * 0.2),
          nodeDimensionsIncludeLabels: true,
        }),
      },
      minZoom: 0.15,
      maxZoom: 3,
      selectionType: 'single',
    });

    cy.on('tap', 'node', (event) => {
      const node = event.target;
      if (!node.data('central') && node.data('slug')) {
        navigate(`/characters/${node.data('slug')}`);
      }
    });
    cy.on('tap', 'edge', (event) => {
      setSelectedEdgeId(event.target.id());
    });

    cyRef.current = cy;
    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [depth, graphData, layout, navigate, nodeShape, visibleEdges]);

  if (loading) {
    return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;
  }

  if (error) {
    return (
      <div className="space-y-4 py-8 text-center">
        <p className="text-red-700" role="alert">{error}</p>
        {slug && <Link to={`/characters/${slug}`}><Button variant="outline">Back to Profile</Button></Link>}
      </div>
    );
  }

  if (!graphData) return null;

  return (
    <div className="space-y-6">
      <header>
        <nav className="mb-2 flex gap-2 text-sm text-stone-500" aria-label="Breadcrumb">
          <Link to="/characters" className="hover:text-stone-700">Characters</Link>
          <span>/</span>
          <Link to={`/characters/${graphData.center.slug}`} className="hover:text-stone-700">
            {graphData.center.canonicalName}
          </Link>
          <span>/</span>
          <span className="font-medium text-stone-900">Relationship Map</span>
        </nav>
        <h1 className="text-3xl font-serif font-bold text-stone-900">Relationship Map</h1>
        <p className="mt-1 text-stone-600">
          Verified direct connections are shown first. Expand the depth to explore further connections.
        </p>
      </header>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <label className="text-sm text-stone-700">
              Connection depth
              <select
                className="input mt-1 block"
                value={depth}
                onChange={(event) => setDepth(Number(event.target.value))}
              >
                {[1, 2, 3].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="text-sm text-stone-700">
              Layout
              <select
                className="input mt-1 block"
                value={layout}
                onChange={(event) => setLayout(event.target.value as GraphLayout)}
              >
                <option value="dagre">Hierarchical</option>
                <option value="circle">Circle</option>
                <option value="grid">Grid</option>
              </select>
            </label>
            <label className="text-sm text-stone-700">
              Node shape
              <select
                className="input mt-1 block"
                value={nodeShape}
                onChange={(event) => setNodeShape(event.target.value as NodeShape)}
              >
                <option value="rectangle">Rectangle</option>
                <option value="circle">Circle</option>
              </select>
            </label>
            <span className="ml-auto text-sm text-stone-600">
              {graphData.stats.nodeCount} people · {graphData.stats.edgeCount} verified connections
            </span>
          </div>

          {relationshipTypes.length > 0 && (
            <fieldset className="border-t border-stone-200 pt-4">
              <legend className="mb-2 text-sm font-medium text-stone-700">Relationship types</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {relationshipTypes.map((type) => (
                  <label key={type} className="flex items-center gap-2 text-sm text-stone-700">
                    <input
                      type="checkbox"
                      checked={visibleTypes.has(type)}
                      onChange={(event) => {
                        setVisibleTypes((current) => {
                          const next = new Set(current);
                          if (event.target.checked) next.add(type);
                          else next.delete(type);
                          return next;
                        });
                      }}
                    />
                    {formatRelationshipType(type)}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </CardContent>
      </Card>

      {graphData.edges.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-stone-600">
            No verified relationships are available for {graphData.center.canonicalName}.
          </CardContent>
        </Card>
      ) : (
        <>
          <Card padding="none" className="overflow-hidden">
            <CardContent>
              <div ref={containerRef} className="h-[560px] w-full" aria-label="Interactive relationship graph" />
            </CardContent>
          </Card>

          {selectedEdge && (
            <Card>
              <CardHeader><CardTitle>Selected relationship</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <p className="font-medium text-stone-900">
                  {graphData.nodes.find((node) => node.id === selectedEdge.source)?.label}
                  {' → '}
                  {graphData.nodes.find((node) => node.id === selectedEdge.target)?.label}
                  {' · '}
                  {formatRelationshipType(selectedEdge.type)}
                </p>
                {selectedEdge.evidence ? (
                  <>
                    <Badge variant="outline">{selectedEdge.evidence.ref}</Badge>
                    <p className="text-sm text-stone-600">{selectedEdge.evidence.text}</p>
                  </>
                ) : (
                  <p className="text-sm text-amber-800">No approved Scripture evidence is attached to this relationship.</p>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Connections ({visibleEdges.length})</CardTitle></CardHeader>
            <CardContent>
              {visibleEdges.length === 0 ? (
                <p className="text-sm text-stone-600">Select one or more relationship types to show connections.</p>
              ) : (
                <ul className="max-h-96 space-y-3 overflow-y-auto">
                  {visibleEdges.map((edge) => {
                    const source = graphData.nodes.find((node) => node.id === edge.source);
                    const target = graphData.nodes.find((node) => node.id === edge.target);
                    return (
                      <li key={edge.id} className="flex flex-wrap items-center gap-3 rounded-lg bg-stone-50 p-3">
                        <Link to={`/characters/${source?.slug ?? edge.source}`} className="font-medium text-stone-900 hover:text-primary-700">
                          {source?.label ?? edge.source}
                        </Link>
                        <span aria-label="to">→</span>
                        <Link to={`/characters/${target?.slug ?? edge.target}`} className="font-medium text-stone-900 hover:text-primary-700">
                          {target?.label ?? edge.target}
                        </Link>
                        <Badge variant="primary">{formatRelationshipType(edge.type)}</Badge>
                        <span className="ml-auto text-sm text-stone-500">{edge.evidence?.ref ?? 'No verse reference'}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
