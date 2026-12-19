import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { bibleApi } from '../lib/api';
import cytoscape, { NodeSingular, EdgeSingular } from 'cytoscape';
import dagre from 'cytoscape-dagre';

cytoscape.use(dagre);

interface GraphNode {
  id: string;
  label: string;
  type: string;
  slug: string;
  central?: boolean;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  direction: 'incoming' | 'outgoing';
  evidence: { ref: string; text: string } | null;
}

interface GraphData {
  center: { id: string; canonicalName: string; slug: string; characterCategory: string };
  nodes: GraphNode[];
  edges: GraphEdge[];
  stats: { nodeCount: number; edgeCount: number; maxDepth: number };
}

export function RelationshipMapPage() {
  const { slug } = useParams<{ slug: string }>();
  const cyRef = useRef<cytoscape.Core | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'family' | 'other'>('all');
  const [depth, setDepth] = useState(2);
  const [layout, setLayout] = useState<'dagre' | 'cose' | 'circle' | 'grid'>('cose');

  const familyTypes = ['spouse', 'parent', 'child', 'sibling', 'creator', 'created', 'ancestor', 'descendant', 'adoptive_father', 'mother', 'protege', 'delegate', 'companion', 'sibling'];

  // Fetch graph data
  useEffect(() => {
    if (!slug) return;

    let cancelled = false;
    const loadGraph = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // First get character ID from slug
        const charResponse = await bibleApi.getCharacter(slug);
        const character = charResponse.data;
        
        if (cancelled) return;
        
        // Fetch graph data
        const response = await fetch(
          `/api/relationships/graph?center=${character.id}&depth=${depth}&limit=200`
        );
        
        if (!response.ok) {
          throw new Error(`Failed to load graph: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (!cancelled) {
          setGraphData(result.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load relationship map');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadGraph();
    return () => { cancelled = true; };
  }, [slug, depth]);

  // Initialize Cytoscape
  useEffect(() => {
    if (!containerRef.current || !graphData) {
      console.log('[RelationshipMap] Missing container or graphData', { container: !!containerRef.current, graphData: !!graphData });
      return;
    }

    console.log('[RelationshipMap] Initializing Cytoscape', { 
      nodes: graphData.nodes.length, 
      edges: graphData.edges.length,
      container: containerRef.current?.clientWidth,
      containerHeight: containerRef.current?.clientHeight
    });

    // Destroy existing instance
    if (cyRef.current) {
      cyRef.current.destroy();
    }

    // Ensure container has dimensions
    const container = containerRef.current;
    if (container.clientWidth === 0 || container.clientHeight === 0) {
      console.warn('[RelationshipMap] Container has zero dimensions, waiting...');
      // Wait for layout
      requestAnimationFrame(() => {
        if (container.clientWidth > 0 && container.clientHeight > 0) {
          console.log('[RelationshipMap] Container ready, initializing');
        }
      });
    }

    // Create a set of valid node IDs for filtering edges
    const validNodeIds = new Set(graphData.nodes.map((n) => n.id));
    
    // Filter edges to only include those where both source and target nodes exist
    let validEdges = graphData.edges.filter(
      (edge) => validNodeIds.has(edge.source) && validNodeIds.has(edge.target)
    );
    
    // Remove duplicate edges by ID (keep first occurrence)
    const seenEdgeIds = new Set<string>();
    validEdges = validEdges.filter((edge) => {
      if (seenEdgeIds.has(edge.id)) {
        return false;
      }
      seenEdgeIds.add(edge.id);
      return true;
    });

    console.log('[RelationshipMap] Valid edges after filtering:', validEdges.length);

    const cy: cytoscape.Core = cytoscape({
      container: containerRef.current,
      elements: [
        ...graphData.nodes.map((node) => ({
          data: {
            id: node.id,
            label: node.label,
            type: node.type,
            slug: node.slug,
            central: node.central || false,
          },
        })),
        ...validEdges.map((edge) => ({
          data: {
            id: edge.id,
            source: edge.source,
            target: edge.target,
            type: edge.type,
            direction: edge.direction,
            evidence: edge.evidence,
          },
        })),
      ],
      style: [
        {
          selector: 'node',
          style: {
            'label': 'data(label)',
            'text-valign': 'center',
            'text-halign': 'center',
            'font-size': '12px',
            'font-weight': 500,
            'color': '#1c1917',
            'background-color': (ele: NodeSingular) => {
              const type = ele.data('type') as string;
              const colors: Record<string, string> = {
                human: '#78716c',
                divine: '#f59e0b',
                angelic: '#a78bfa',
                group: '#f97316',
                symbolic: '#ec4899',
                animal: '#65a30d',
                central: '#2563eb',
              };
              return ele.data('central') ? '#2563eb' : (colors[type] || '#78716c');
            },
            'width': (ele: NodeSingular) => ele.data('central') ? '50px' : '40px',
            'height': (ele: NodeSingular) => ele.data('central') ? '50px' : '40px',
            'border-width': (ele: NodeSingular) => ele.data('central') ? 3 : 1,
            'border-color': (ele: NodeSingular) => ele.data('central') ? '#1d4ed8' : '#e7e5e4',
            'text-wrap': 'wrap',
            'text-max-width': '80px',
            'text-outline-width': 2,
            'text-outline-color': '#ffffff',
            'z-index': (ele: NodeSingular) => ele.data('central') ? 10 : 1,
          },
        },
        {
          selector: 'edge',
          style: {
            'width': 2,
            'line-color': (ele: EdgeSingular) => {
              const type = ele.data('type') as string;
              const colors: Record<string, string> = {
                spouse: '#ec4899',
                parent: '#2563eb',
                child: '#2563eb',
                sibling: '#16a34a',
                creator: '#f59e0b',
                created: '#f59e0b',
                ancestor: '#8b5cf6',
                descendant: '#8b5cf6',
                adoptive_father: '#0ea5e9',
                mother: '#ec4899',
                protege: '#06b6d4',
                delegate: '#06b6d4',
                companion: '#06b6d4',
                enemy: '#ef4444',
                reports_to: '#64748b',
                covenant_partner: '#f97316',
              };
              return colors[type] || '#78716c';
            },
            'target-arrow-shape': 'triangle',
            'target-arrow-color': (ele: EdgeSingular) => {
              const type = ele.data('type') as string;
              const colors: Record<string, string> = {
                spouse: '#ec4899',
                parent: '#2563eb',
                child: '#2563eb',
                sibling: '#16a34a',
                creator: '#f59e0b',
                created: '#f59e0b',
                ancestor: '#8b5cf6',
                descendant: '#8b5cf6',
                adoptive_father: '#0ea5e9',
                mother: '#ec4899',
                protege: '#06b6d4',
                delegate: '#06b6d4',
                companion: '#06b6d4',
                enemy: '#ef4444',
                reports_to: '#64748b',
                covenant_partner: '#f97316',
              };
              return colors[type] || '#78716c';
            },
            'curve-style': 'bezier',
            'label': 'data(type)',
            'font-size': '9px',
            'text-background-opacity': 1,
            'text-background-color': '#ffffff',
            'text-background-padding': '2px',
            'text-outline-width': 1,
            'text-outline-color': '#ffffff',
          },
        },
        {
          selector: ':selected',
          style: {
            'border-width': 4,
            'border-color': '#2563eb',
            'line-color': '#2563eb',
            'target-arrow-color': '#2563eb',
            'z-index': 9999,
          },
        },
        {
          selector: '.filtered',
          style: {
            'opacity': 0.2,
            'label': '',
          },
        },
      ],
      layout: {
        name: layout,
        ...(layout === 'dagre' && {
          rankDir: 'TB',
          align: 'center',
          rankSep: 80,
          nodeSep: 60,
          edgeSep: 20,
        }),
        ...(layout === 'cose' && {
          nodeRepulsion: 4000,
          idealEdgeLength: 100,
          edgeElasticity: 0.45,
          nestingFactor: 1.2,
          gravity: 1,
          numIter: 1000,
          tile: true,
          animate: true,
          animationDuration: 500,
        }),
      },
      minZoom: 0.1,
      maxZoom: 3,
      zoomingEnabled: true,
      panningEnabled: true,
      boxSelectionEnabled: true,
      selectionType: 'single',
    });

    console.log('[RelationshipMap] Cytoscape initialized, running layout:', layout);

    cyRef.current = cy;

    // Run layout with fallback
    const runLayout = (layoutName: string) => {
      try {
        const layoutOptions: any = { name: layoutName };
        if (layoutName === 'dagre') {
          layoutOptions.rankDir = 'TB';
          layoutOptions.align = 'center';
          layoutOptions.rankSep = 80;
          layoutOptions.nodeSep = 60;
        } else if (layoutName === 'cose') {
          layoutOptions.nodeRepulsion = 4000;
          layoutOptions.idealEdgeLength = 100;
          layoutOptions.edgeElasticity = 0.45;
          layoutOptions.nestingFactor = 1.2;
          layoutOptions.gravity = 1;
          layoutOptions.numIter = 1000;
          layoutOptions.tile = true;
          layoutOptions.animate = true;
          layoutOptions.animationDuration = 500;
        }
        cy.layout(layoutOptions).run();
        console.log('[RelationshipMap] Layout completed:', layoutName);
        return true;
      } catch (error) {
        console.error('[RelationshipMap] Layout failed:', layoutName, error);
        return false;
      }
    };

    // Try requested layout, fallback to cose if dagre fails
    let layoutSuccess = runLayout(layout);
    if (!layoutSuccess && layout !== 'cose') {
      console.warn('[RelationshipMap] Falling back to cose layout');
      layoutSuccess = runLayout('cose');
      if (layoutSuccess) {
        setLayout('cose');
      }
    }
    if (!layoutSuccess) {
      console.warn('[RelationshipMap] All layouts failed, trying circle');
      runLayout('circle');
    }

    // Event handlers
    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      if (node.data('slug')) {
        window.open(`/characters/${node.data('slug')}`, '_blank');
      }
    });

    cy.on('tap', 'edge', (evt) => {
      const edge = evt.target;
      const evidence = edge.data('evidence');
      if (evidence) {
        alert(`${edge.data('type')} relationship\nEvidence: ${evidence.ref}\n${evidence.text}`);
      }
    });

    // Filter handler
    const applyFilter = () => {
      if (!cy) return;
      cy.nodes().removeClass('filtered');
      cy.edges().removeClass('filtered');
      
      if (filter !== 'all') {
        const familyEdges = cy.edges().filter((e) => familyTypes.includes(e.data('type')));
        const otherEdges = cy.edges().filter((e) => !familyTypes.includes(e.data('type')));
        
        if (filter === 'family') {
          otherEdges.addClass('filtered');
          otherEdges.connectedNodes().addClass('filtered');
        } else {
          familyEdges.addClass('filtered');
          familyEdges.connectedNodes().addClass('filtered');
        }
      }
    };

    cy.on('layoutstop', applyFilter);
    applyFilter();

    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [graphData, filter, layout]);

  // Re-run layout when layout type changes
  useEffect(() => {
    if (cyRef.current && graphData) {
      cyRef.current.layout({ name: layout, ...(layout === 'dagre' && { rankDir: 'TB', align: 'center', rankSep: 80, nodeSep: 60 }) }).run();
    }
  }, [layout]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error}</p>
        <Link to="/characters">
          <Button variant="outline">Back to Character Directory</Button>
        </Link>
      </div>
    );
  }

  if (!graphData) {
    return (
      <div className="text-center py-12">
        <p className="text-stone-500">No relationship data available for this character.</p>
        <Link to={`/characters/${slug}`}>
          <Button variant="outline">Back to Profile</Button>
        </Link>
      </div>
    );
  }

  const filteredEdges = graphData!.edges.filter((e) => {
    if (filter === 'all') return true;
    if (filter === 'family') return familyTypes.includes(e.type);
    return !familyTypes.includes(e.type);
  });

  const relationshipTypes = [...new Set(graphData!.edges.map((e) => e.type))].sort();
  const familyTypeCount = graphData!.edges.filter((e) => familyTypes.includes(e.type)).length;
  const otherTypeCount = graphData!.edges.filter((e) => !familyTypes.includes(e.type)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex gap-2 text-sm text-stone-500 mb-2" aria-label="Breadcrumb">
            <Link to="/characters" className="hover:text-stone-700">Characters</Link>
            <span>/</span>
            <Link to={`/characters/${graphData.center.slug}`} className="hover:text-stone-700">{graphData.center.canonicalName}</Link>
            <span>/</span>
            <span className="text-stone-900 font-medium">Relationship Map</span>
          </nav>
          <h1 className="text-3xl font-serif font-bold text-stone-900">Relationship Map</h1>
          <p className="text-stone-600 mt-1">
            Visualize connections between {graphData.center.canonicalName} and other biblical characters
          </p>
        </div>
        <Link to={`/characters/${graphData.center.slug}`}>
          <Button variant="outline">Back to Profile</Button>
        </Link>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-stone-600">Filter:</span>
              <Button variant={filter === 'all' ? 'primary' : 'outline'} size="sm" onClick={() => setFilter('all')}>All</Button>
              <Button variant={filter === 'family' ? 'primary' : 'outline'} size="sm" onClick={() => setFilter('family')}>Family ({familyTypeCount})</Button>
              <Button variant={filter === 'other' ? 'primary' : 'outline'} size="sm" onClick={() => setFilter('other')}>Other ({otherTypeCount})</Button>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-sm text-stone-600">Depth:</span>
              <select value={depth} onChange={(e) => setDepth(Number(e.target.value))} className="border border-stone-300 rounded px-2 py-1 text-sm">
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={4}>4</option>
              </select>
              <span className="text-sm text-stone-600">Layout:</span>
              <select value={layout} onChange={(e) => setLayout(e.target.value as any)} className="border border-stone-300 rounded px-2 py-1 text-sm">
                <option value="dagre">Hierarchical</option>
                <option value="cose">Force-directed</option>
                <option value="circle">Circle</option>
                <option value="grid">Grid</option>
              </select>
            </div>
          </div>
          
          {/* Legend */}
          <div className="flex flex-wrap gap-2 text-xs text-stone-600 border-t border-stone-200 pt-4">
            <span className="font-medium">Relationship types:</span>
            {relationshipTypes.map((type) => (
              <Badge key={type} variant="outline" size="sm">{type.replace(/_/g, ' ')}</Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Graph Visualization */}
      <Card className="min-h-[600px]">
        <CardContent className="h-full p-0">
          <div ref={containerRef} className="w-full h-[600px]" style={{ width: '100%', height: '600px' }} />
        </CardContent>
      </Card>

      {/* Relationships List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Relationships ({filteredEdges.length})</CardTitle>
            <span className="text-sm text-stone-500">
              {graphData.stats.nodeCount} characters, {graphData.stats.edgeCount} connections
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredEdges.map((edge, i) => {
              const sourceNode = graphData.nodes.find((n) => n.id === edge.source);
              const targetNode = graphData.nodes.find((n) => n.id === edge.target);
              return (
                <div key={i} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-stone-50 rounded-lg">
                  <div className="flex items-center gap-3 min-w-0">
                    <Badge variant="primary">{edge.type.replace(/_/g, ' ')}</Badge>
                    <div className="flex items-center gap-2 min-w-0">
                      <Link to={`/characters/${sourceNode?.slug || edge.source}`} className="font-medium text-stone-900 hover:text-primary-600 truncate">
                        {sourceNode?.label || edge.source}
                      </Link>
                      <span className="mx-2 text-stone-400">{edge.direction === 'outgoing' ? '→' : '←'}</span>
                      <Link to={`/characters/${targetNode?.slug || edge.target}`} className="font-medium text-stone-900 hover:text-primary-600 truncate">
                        {targetNode?.label || edge.target}
                      </Link>
                    </div>
                  </div>
                  <Badge variant="outline" size="sm">
                    {edge.evidence ? edge.evidence.ref : 'No verse evidence'}
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Connected Characters */}
      <Card>
        <CardHeader>
          <CardTitle>Connected Characters ({graphData.nodes.length - 1})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {graphData.nodes.filter((n) => !n.central).map((node) => (
              <Link key={node.id} to={`/characters/${node.slug}`} className="block">
                <div className="p-4 bg-stone-50 rounded-lg hover:bg-stone-100 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-stone-900 truncate">{node.label}</h4>
                    <Badge variant={node.type === 'divine' ? 'warning' : node.type === 'angelic' ? 'success' : 'primary'} size="sm">{node.type}</Badge>
                  </div>
                  <p className="text-sm text-stone-600">Connected</p>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}