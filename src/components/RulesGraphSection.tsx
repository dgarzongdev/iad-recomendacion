import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { AssociationRule, ItemFrequency } from '../types/apriori';

interface RulesGraphSectionProps {
  rules: AssociationRule[];
  itemFrequencies: ItemFrequency[];
  filterValue: string;
  onFilterChange: (val: string) => void;
}

interface GraphNode {
  id: string;
  x: number;
  y: number;
  support: number;
  maxLift: number;
  degree: number;
  radius: number;
}

interface GraphEdge {
  key: string;
  source: string;
  target: string;
  rules: AssociationRule[];
  maxLift: number;
  maxConfidence: number;
  maxSupport: number;
}

const WIDTH = 920;
const HEIGHT = 500;

function getLiftColor(lift: number): string {
  if (lift >= 2.5) return '#059669'; // Emerald: Muy alta
  if (lift >= 1.5) return '#1d4ed8'; // Cobalt: Alta
  return '#64748b'; // Slate: Moderada
}

function getLiftStrokeWidth(lift: number): number {
  if (lift >= 2.5) return 2.8;
  if (lift >= 1.5) return 2.1;
  return 1.5;
}

function computeForceLayout(
  nodeIds: string[],
  edges: GraphEdge[],
  supportMap: Map<string, number>,
  liftMap: Map<string, number>,
  degreeMap: Map<string, number>
): Record<string, GraphNode> {
  const n = nodeIds.length;
  const cx = WIDTH / 2;
  const cy = HEIGHT / 2;
  const rx = Math.min(320, 120 + n * 16);
  const ry = Math.min(185, 85 + n * 9);

  const positions = nodeIds.map((id, idx) => {
    const angle = (2 * Math.PI * idx) / Math.max(1, n) - Math.PI / 2;
    return {
      id,
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
      vx: 0,
      vy: 0,
    };
  });

  const idxById = new Map(positions.map((p, i) => [p.id, i]));

  // Run 110 deterministic iterations of Fruchterman-Reingold style layout
  for (let iter = 0; iter < 110; iter++) {
    const cooling = 1 - iter / 115;

    // Repulsion between all node pairs
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = positions[i].x - positions[j].x;
        const dy = positions[i].y - positions[j].y;
        const distSq = dx * dx + dy * dy + 0.01;
        const dist = Math.sqrt(distSq);
        const repulse = 4200 / distSq;
        const fx = (dx / dist) * repulse;
        const fy = (dy / dist) * repulse;
        positions[i].vx += fx;
        positions[i].vy += fy;
        positions[j].vx -= fx;
        positions[j].vy -= fy;
      }
    }

    // Attraction along edges
    for (const edge of edges) {
      const si = idxById.get(edge.source);
      const ti = idxById.get(edge.target);
      if (si === undefined || ti === undefined) continue;
      const dx = positions[ti].x - positions[si].x;
      const dy = positions[ti].y - positions[si].y;
      const dist = Math.sqrt(dx * dx + dy * dy) + 0.01;
      const targetLen = 155;
      const force = (dist - targetLen) * 0.035;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      positions[si].vx += fx;
      positions[si].vy += fy;
      positions[ti].vx -= fx;
      positions[ti].vy -= fy;
    }

    // Gentle centering gravity
    for (let i = 0; i < n; i++) {
      positions[i].vx += (cx - positions[i].x) * 0.018;
      positions[i].vy += (cy - positions[i].y) * 0.022;

      const stepLimit = 18 * cooling;
      const mag = Math.sqrt(positions[i].vx ** 2 + positions[i].vy ** 2);
      if (mag > 0) {
        const clamped = Math.min(mag, stepLimit);
        positions[i].x += (positions[i].vx / mag) * clamped;
        positions[i].y += (positions[i].vy / mag) * clamped;
      }
      positions[i].vx *= 0.4;
      positions[i].vy *= 0.4;

      // Keep inside viewport bounds with padding for labels
      positions[i].x = Math.max(85, Math.min(WIDTH - 85, positions[i].x));
      positions[i].y = Math.max(52, Math.min(HEIGHT - 56, positions[i].y));
    }
  }

  const maxSupport = Math.max(0.05, ...Array.from(supportMap.values()));
  const result: Record<string, GraphNode> = {};

  for (const pos of positions) {
    const sup = supportMap.get(pos.id) ?? 0.05;
    const normalized = Math.sqrt(sup / maxSupport);
    const radius = 12 + normalized * 14;
    result[pos.id] = {
      id: pos.id,
      x: pos.x,
      y: pos.y,
      support: sup,
      maxLift: liftMap.get(pos.id) ?? 1,
      degree: degreeMap.get(pos.id) ?? 0,
      radius,
    };
  }

  return result;
}

export const RulesGraphSection: React.FC<RulesGraphSectionProps> = ({
  rules,
  itemFrequencies,
  filterValue,
  onFilterChange,
}) => {
  const [zoom, setZoom] = useState(1);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [hoveredEdgeKey, setHoveredEdgeKey] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [nodePositions, setNodePositions] = useState<Record<string, GraphNode>>({});
  const svgRef = useRef<SVGSVGElement>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const supportMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of itemFrequencies) {
      map.set(f.item, f.support);
    }
    return map;
  }, [itemFrequencies]);

  // All products participating in discovered rules
  const graphProducts = useMemo(() => {
    const set = new Set<string>();
    for (const r of rules) {
      r.antecedent.forEach((i) => set.add(i));
      r.consequent.forEach((i) => set.add(i));
    }
    return Array.from(set).sort();
  }, [rules]);

  // Active subset of rules shown in the graph
  const visibleRules = useMemo(() => {
    if (rules.length === 0) return [];
    if (filterValue === 'all') {
      return rules.slice(0, 28);
    }
    if (filterValue.startsWith('rule:')) {
      const ruleId = filterValue.slice(5);
      return rules.filter((r) => r.id === ruleId);
    }
    if (filterValue.startsWith('item:')) {
      const item = filterValue.slice(5);
      return rules.filter(
        (r) => r.antecedent.includes(item) || r.consequent.includes(item)
      );
    }
    return rules.slice(0, 28);
  }, [rules, filterValue]);

  const { nodeIds, edges, liftMap, degreeMap } = useMemo(() => {
    const edgeMap = new Map<string, GraphEdge>();
    const nodesSet = new Set<string>();
    const lMap = new Map<string, number>();
    const dMap = new Map<string, number>();

    for (const r of visibleRules) {
      for (const src of r.antecedent) {
        nodesSet.add(src);
        lMap.set(src, Math.max(lMap.get(src) ?? 0, r.lift));
        for (const tgt of r.consequent) {
          nodesSet.add(tgt);
          lMap.set(tgt, Math.max(lMap.get(tgt) ?? 0, r.lift));
          if (src === tgt) continue;
          const key = `${src}-->${tgt}`;
          const existing = edgeMap.get(key);
          if (existing) {
            if (!existing.rules.some((er) => er.id === r.id)) {
              existing.rules.push(r);
            }
            existing.maxLift = Math.max(existing.maxLift, r.lift);
            existing.maxConfidence = Math.max(existing.maxConfidence, r.confidence);
            existing.maxSupport = Math.max(existing.maxSupport, r.support);
          } else {
            edgeMap.set(key, {
              key,
              source: src,
              target: tgt,
              rules: [r],
              maxLift: r.lift,
              maxConfidence: r.confidence,
              maxSupport: r.support,
            });
            dMap.set(src, (dMap.get(src) ?? 0) + 1);
            dMap.set(tgt, (dMap.get(tgt) ?? 0) + 1);
          }
        }
      }
    }

    return {
      nodeIds: Array.from(nodesSet),
      edges: Array.from(edgeMap.values()),
      liftMap: lMap,
      degreeMap: dMap,
    };
  }, [visibleRules]);

  const recomputeLayout = () => {
    setNodePositions(computeForceLayout(nodeIds, edges, supportMap, liftMap, degreeMap));
  };

  useEffect(() => {
    recomputeLayout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeIds.join('|'), edges.map((e) => e.key).join('|')]);

  const clientToSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    const rawX = (clientX - rect.left) * scaleX;
    const rawY = (clientY - rect.top) * scaleY;
    // Account for centered zoom
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;
    return {
      x: cx + (rawX - cx) / zoom,
      y: cy + (rawY - cy) / zoom,
    };
  };

  const handleNodePointerDown = (e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    const node = nodePositions[id];
    if (!node) return;
    const pt = clientToSvgCoords(e.clientX, e.clientY);
    dragOffsetRef.current = { dx: node.x - pt.x, dy: node.y - pt.y };
    setDraggingId(id);
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingId) return;
    const pt = clientToSvgCoords(e.clientX, e.clientY);
    const nx = Math.max(60, Math.min(WIDTH - 60, pt.x + dragOffsetRef.current.dx));
    const ny = Math.max(40, Math.min(HEIGHT - 45, pt.y + dragOffsetRef.current.dy));
    setNodePositions((prev) => {
      const curr = prev[draggingId];
      if (!curr) return prev;
      return {
        ...prev,
        [draggingId]: { ...curr, x: nx, y: ny },
      };
    });
  };

  const handlePointerUp = () => {
    setDraggingId(null);
  };

  const activeFocusItem = filterValue.startsWith('item:') ? filterValue.slice(5) : null;
  const activeRuleId = filterValue.startsWith('rule:') ? filterValue.slice(5) : null;

  const inspectedEdge = edges.find((e) => e.key === hoveredEdgeKey);
  const inspectedNode = hoveredNode ? nodePositions[hoveredNode] : null;

  return (
    <section
      id="paso-5"
      className="bg-white border border-slate-200 rounded-xl p-6"
      aria-labelledby="paso-5-titulo"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Paso 05</span>
            <span aria-hidden="true">·</span>
            <span>Tamaño por Soporte · Color por Lift</span>
          </div>
          <h2 id="paso-5-titulo" className="text-xl font-semibold text-slate-900 mt-1">
            Visualización de Grafos de Reglas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="graph-filter" className="sr-only">
            Seleccionar por producto o ID de regla
          </label>
          <select
            id="graph-filter"
            value={filterValue}
            onChange={(e) => onFilterChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 max-w-xs"
          >
            <option value="all">
              Seleccionar por producto o ID de regla (Todos · Top {Math.min(28, rules.length)})
            </option>
            {graphProducts.length > 0 && (
              <optgroup label="Filtrar por Producto">
                {graphProducts.map((prod) => (
                  <option key={`item:${prod}`} value={`item:${prod}`}>
                    Producto: {prod}
                  </option>
                ))}
              </optgroup>
            )}
            {rules.length > 0 && (
              <optgroup label="Filtrar por ID de Regla">
                {rules.slice(0, 40).map((r) => (
                  <option key={`rule:${r.id}`} value={`rule:${r.id}`}>
                    {r.id}: {r.antecedent.join(' + ')} → {r.consequent.join(' + ')}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
              title="Alejar"
              className="p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono tabular-nums text-slate-600 border-x border-slate-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              title="Acercar"
              className="p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setZoom(1);
              recomputeLayout();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reorganizar</span>
          </button>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-3 text-xs text-slate-600 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-5">
          <span className="font-medium text-slate-800">Escala de Lift:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-1 rounded-full bg-slate-500 inline-block" />
            <span>Moderado (1.0x – 1.49x)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-1 rounded-full bg-blue-700 inline-block" />
            <span>Alto (1.5x – 2.49x)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-1 rounded-full bg-emerald-600 inline-block" />
            <span>Muy alto (≥ 2.5x)</span>
          </span>
        </div>
        <span className="text-[11px] text-slate-500">
          Arrastra los nodos para reubicar · Haz clic en un nodo para aislar sus conexiones
        </span>
      </div>

      {visibleRules.length === 0 ? (
        <div className="h-[340px] flex items-center justify-center text-xs text-slate-500">
          No hay reglas activas para graficar con los parámetros actuales.
        </div>
      ) : (
        <div className="relative mt-4 border border-slate-200 rounded-lg bg-slate-50/40 overflow-hidden">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="w-full h-[460px] select-none touch-none"
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            <defs>
              <pattern id="dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="1" fill="#e2e8f0" />
              </pattern>
              {(['#64748b', '#1d4ed8', '#059669'] as const).map((color) => (
                <marker
                  key={color}
                  id={`arrow-${color.slice(1)}`}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={color} />
                </marker>
              ))}
            </defs>

            <rect width={WIDTH} height={HEIGHT} fill="url(#dot-grid)" />

            <g
              transform={`translate(${WIDTH / 2}, ${HEIGHT / 2}) scale(${zoom}) translate(${-WIDTH / 2}, ${-HEIGHT / 2})`}
            >
              {/* Directed curved edges */}
              {edges.map((edge) => {
                const s = nodePositions[edge.source];
                const t = nodePositions[edge.target];
                if (!s || !t) return null;

                const dx = t.x - s.x;
                const dy = t.y - s.y;
                const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                const ux = dx / dist;
                const uy = dy / dist;

                // Curve perpendicular offset so A->B and B->A separate cleanly
                const nx = -uy;
                const ny = ux;
                const curveOffset = Math.min(34, dist * 0.16);
                const mx = (s.x + t.x) / 2 + nx * curveOffset;
                const my = (s.y + t.y) / 2 + ny * curveOffset;

                // Trim endpoints to node radius + arrow padding
                const startX = s.x + ux * (s.radius + 3);
                const startY = s.y + uy * (s.radius + 3);
                const endX = t.x - ux * (t.radius + 7);
                const endY = t.y - uy * (t.radius + 7);

                const color = getLiftColor(edge.maxLift);
                const strokeW = getLiftStrokeWidth(edge.maxLift);

                const isHighlighted =
                  hoveredEdgeKey === edge.key ||
                  (hoveredNode !== null &&
                    (edge.source === hoveredNode || edge.target === hoveredNode)) ||
                  (activeFocusItem !== null &&
                    (edge.source === activeFocusItem || edge.target === activeFocusItem)) ||
                  (activeRuleId !== null && edge.rules.some((r) => r.id === activeRuleId));

                const isDimmed =
                  (hoveredNode !== null &&
                    edge.source !== hoveredNode &&
                    edge.target !== hoveredNode) ||
                  (hoveredEdgeKey !== null && hoveredEdgeKey !== edge.key);

                return (
                  <g
                    key={edge.key}
                    onMouseEnter={() => setHoveredEdgeKey(edge.key)}
                    onMouseLeave={() => setHoveredEdgeKey(null)}
                    className="cursor-pointer"
                  >
                    {/* Wide invisible hit target */}
                    <path
                      d={`M ${startX} ${startY} Q ${mx} ${my} ${endX} ${endY}`}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={14}
                    />
                    <path
                      d={`M ${startX} ${startY} Q ${mx} ${my} ${endX} ${endY}`}
                      fill="none"
                      stroke={color}
                      strokeWidth={isHighlighted ? strokeW + 1.2 : strokeW}
                      strokeOpacity={isDimmed ? 0.18 : isHighlighted ? 0.95 : 0.65}
                      markerEnd={`url(#arrow-${color.slice(1)})`}
                    />
                    {/* Rule label on midpoint when highlighted or few edges */}
                    {(isHighlighted || edges.length <= 8) && (
                      <text
                        x={mx}
                        y={my - 4}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        fill={color}
                        fontWeight="600"
                      >
                        {edge.rules.map((r) => r.id).slice(0, 2).join(',')} · {edge.maxLift.toFixed(1)}x
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {nodeIds.map((id) => {
                const node = nodePositions[id];
                if (!node) return null;

                const isHovered = hoveredNode === id;
                const isSelectedFocus = activeFocusItem === id;
                const color = getLiftColor(node.maxLift);

                const connectedToHover =
                  hoveredNode === null ||
                  hoveredNode === id ||
                  edges.some(
                    (e) =>
                      (e.source === hoveredNode && e.target === id) ||
                      (e.target === hoveredNode && e.source === id)
                  );

                return (
                  <g
                    key={id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onPointerDown={(e) => handleNodePointerDown(e, id)}
                    onMouseEnter={() => setHoveredNode(id)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={() => {
                      if (!draggingId) {
                        onFilterChange(
                          filterValue === `item:${id}` ? 'all' : `item:${id}`
                        );
                      }
                    }}
                    className="cursor-grab active:cursor-grabbing"
                    style={{ opacity: connectedToHover ? 1 : 0.28 }}
                  >
                    {(isHovered || isSelectedFocus) && (
                      <circle
                        r={node.radius + 5}
                        fill="none"
                        stroke={color}
                        strokeWidth={1.5}
                        strokeDasharray="3 2"
                      />
                    )}
                    <circle
                      r={node.radius}
                      fill="#ffffff"
                      stroke={color}
                      strokeWidth={isSelectedFocus || isHovered ? 3 : 2}
                    />
                    <circle
                      r={Math.max(4, node.radius * 0.42)}
                      fill={color}
                      fillOpacity={0.18}
                    />
                    <text
                      y={node.radius + 14}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelectedFocus || isHovered ? '700' : '500'}
                      fill="#0f172a"
                      style={{ paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: '3px' }}
                    >
                      {id.length > 22 ? `${id.slice(0, 20)}…` : id}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Inspection Bar */}
          <div className="bg-white border-t border-slate-200 px-4 py-2.5 min-h-[42px] flex flex-wrap items-center justify-between gap-3 text-xs">
            {inspectedEdge ? (
              <div className="flex flex-wrap items-center gap-3 text-slate-800">
                <span className="font-mono font-semibold text-blue-700">
                  {inspectedEdge.rules.map((r) => r.id).join(' / ')}
                </span>
                <span className="font-medium">
                  {inspectedEdge.source} → {inspectedEdge.target}
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono tabular-nums">
                  Soporte {(inspectedEdge.maxSupport * 100).toFixed(1)}%
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono tabular-nums">
                  Confianza {(inspectedEdge.maxConfidence * 100).toFixed(1)}%
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono font-semibold tabular-nums">
                  Lift {inspectedEdge.maxLift.toFixed(2)}x
                </span>
              </div>
            ) : inspectedNode ? (
              <div className="flex flex-wrap items-center gap-3 text-slate-800">
                <span className="font-semibold">{inspectedNode.id}</span>
                <span className="text-slate-400">·</span>
                <span className="font-mono tabular-nums">
                  Soporte individual: {(inspectedNode.support * 100).toFixed(1)}%
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono tabular-nums">
                  Conexiones activas: {inspectedNode.degree}
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono tabular-nums">
                  Lift máximo asociado: {inspectedNode.maxLift.toFixed(2)}x
                </span>
              </div>
            ) : (
              <span className="text-slate-500">
                Pasa el cursor sobre un nodo o arista direccionada para inspeccionar Soporte, Confianza y Lift exactos.
              </span>
            )}

            {filterValue !== 'all' && (
              <button
                type="button"
                onClick={() => onFilterChange('all')}
                className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
              >
                Mostrar todas las conexiones
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
