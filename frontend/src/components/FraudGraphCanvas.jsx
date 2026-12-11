import React, { useEffect, useMemo, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { LocateFixed, Minus, Plus } from 'lucide-react';

/**
 * Realistic Cartographic Street-Map + Tactical Pin & Floating Callout Fraud Network Radar.
 * Uses Cytoscape.js headlessly to compute optimal non-overlapping graph topology coordinates,
 * and renders a realistic minimalist urban street/river/block cartographic base map with
 * pulsing map-pin dots, curved two-tone route links, and crisp elevated callout badges.
 */
export default function FraudGraphCanvas({
  graphData,
  mode = 'full',
  onSelectNode,
  heightClass = 'h-72',
}) {
  const wrapRef = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const isMapCompact = mode === 'map';
  const W = 900;
  const H = isMapCompact ? 420 : 540;

  // Compute clean normalized node coordinates via headless Cytoscape layout
  const layoutResult = useMemo(() => {
    const rawNodes = graphData?.nodes || [];
    const rawEdges = graphData?.edges || [];
    if (rawNodes.length === 0) return { nodes: [], edges: [] };

    const cy = cytoscape({
      headless: true,
      elements: [
        ...rawNodes.map((n) => ({ data: { ...n.data } })),
        ...rawEdges.map((e) => ({ data: { ...e.data } })),
      ],
    });

    const layout = cy.layout({
      name: rawNodes.length <= 5 ? 'concentric' : 'cose',
      animate: false,
      idealEdgeLength: 140,
      nodeRepulsion: 9000,
      padding: 60,
      randomize: false,
    });
    layout.run();

    const positions = rawNodes.map((n) => {
      const pos = cy.getElementById(n.data.id).position();
      return { id: n.data.id, x: pos.x || 0, y: pos.y || 0, data: n.data };
    });

    cy.destroy();

    const xs = positions.map((p) => p.x);
    const ys = positions.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);

    const padX = isMapCompact ? 135 : 145;
    const padTop = isMapCompact ? 92 : 100;
    const padBottom = isMapCompact ? 64 : 78;

    const mappedNodes = positions.map((p, idx) => {
      let nx =
        rawNodes.length === 1
          ? W / 2
          : padX + ((p.x - minX) / spanX) * (W - padX * 2);
      let ny =
        rawNodes.length === 1
          ? H / 2 + 12
          : padTop + ((p.y - minY) / spanY) * (H - padTop - padBottom);

      // Gentle deterministic stagger so horizontal callout pills never collide
      if (rawNodes.length > 2) {
        ny += (idx % 2 === 0 ? -12 : 12);
      }
      return { id: p.id, x: nx, y: ny, data: p.data };
    });

    const byId = Object.fromEntries(mappedNodes.map((n) => [n.id, n]));
    const mappedEdges = rawEdges
      .map((e) => {
        const s = byId[e.data.source];
        const t = byId[e.data.target];
        if (!s || !t) return null;
        return {
          id: e.data.id,
          source: s,
          target: t,
          relation: e.data.relation,
          explanation: e.data.explanation,
        };
      })
      .filter(Boolean);

    return { nodes: mappedNodes, edges: mappedEdges };
  }, [graphData, isMapCompact, H]);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [graphData, mode]);

  function handlePointerDown(e) {
    if (e.target.closest('[data-node-pill="true"]') || e.target.closest('button')) return;
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  }

  function handlePointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  }

  function handlePointerUp() {
    setDragging(false);
  }

  const nodesCount = layoutResult.nodes.length;

  return (
    <div
      ref={wrapRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className={`relative w-full ${heightClass} bg-[#E8ECF0] overflow-hidden select-none ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {nodesCount === 0 ? (
        <div className="relative z-10 flex flex-col items-center justify-center h-full px-6 text-center">
          <span className="inline-block px-3.5 py-1 rounded-full bg-black text-white text-xs font-extrabold mb-2 shadow-sm">
            ISOLATED IDENTIFIER • NO LINKED RING
          </span>
          <p className="text-xs font-semibold text-zinc-600 max-w-xs">
            No shared phishing domains or co-reported mule wallets found on the Fraud Network Map.
          </p>
        </div>
      ) : null}

      {/* REALISTIC URBAN VECTOR CARTOGRAPHY + PIN-AND-CALLOUT NETWORK OVERLAY */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          {/* Soft drop shadow for floating map callout pills */}
          <filter id="pinPillShadow" x="-20%" y="-25%" width="140%" height="160%">
            <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.18" />
          </filter>
          <filter id="routeGlowRed" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2.5" floodColor="#E11D2E" floodOpacity="0.32" />
          </filter>
          {/* Subtle animated dash keyframe via SVG */}
          <style>{`
            @keyframes pulseRing {
              0% { transform: scale(0.85); opacity: 0.75; }
              70% { transform: scale(1.95); opacity: 0; }
              100% { transform: scale(2.0); opacity: 0; }
            }
            @keyframes dashFlow {
              to { stroke-dashoffset: -28; }
            }
            .radar-pulse {
              transform-box: fill-box;
              transform-origin: center;
              animation: pulseRing 2.4s cubic-bezier(0.2, 0.7, 0.3, 1) infinite;
            }
            .threat-flow-line {
              stroke-dasharray: 7 7;
              animation: dashFlow 1.4s linear infinite;
            }
          `}</style>
        </defs>

        <g
          transform={`translate(${pan.x + (W * (1 - zoom)) / 2}, ${
            pan.y + (H * (1 - zoom)) / 2
          }) scale(${zoom})`}
        >
          {/* 1. CARTOGRAPHIC BASE LAND & URBAN BLOCKS */}
          <rect x="-300" y="-300" width={W + 600} height={H + 600} fill="#EAECEF" />

          {/* Urban Green Parks / Zones (Ramna / Chandrima / Hatirjheel Parklands) */}
          <polygon points="95,70 195,58 215,135 112,148" fill="#DDE7DF" opacity="0.85" />
          <polygon points="640,305 760,290 785,375 660,392" fill="#DDE7DF" opacity="0.8" />
          <polygon points="350,395 455,385 470,460 340,468" fill="#E1EAE3" opacity="0.75" />

          {/* Realistic Winding River & Lake Channels (Hatirjheel / Buriganga Cartography) */}
          <path
            d="M -80,365 C 85,340 190,415 335,375 C 470,338 555,215 695,220 C 805,224 885,175 1020,150 L 1020,202 C 885,225 810,272 692,268 C 572,264 490,382 342,422 C 192,462 82,390 -80,418 Z"
            fill="#CCD9E6"
          />
          <path
            d="M 540,-40 C 555,65 612,135 675,230"
            stroke="#CCD9E6"
            strokeWidth="22"
            fill="none"
            strokeLinecap="round"
          />

          {/* Subtle Built-Up City Block Parcels */}
          {[
            [60, 170, 88, 52],
            [162, 165, 96, 56],
            [278, 92, 108, 62],
            [412, 82, 114, 68],
            [282, 175, 110, 74],
            [415, 172, 104, 72],
            [565, 88, 95, 64],
            [682, 76, 115, 68],
            [115, 250, 120, 65],
            [258, 268, 98, 58],
            [520, 295, 102, 64],
            [705, 165, 108, 55],
          ].map(([bx, by, bw, bh], i) => (
            <rect
              key={i}
              x={bx}
              y={by}
              width={bw}
              height={bh}
              rx="4"
              fill="#E2E5EA"
              opacity="0.75"
            />
          ))}

          {/* Minor Neighborhood Street Grid */}
          <g stroke="#F7F8FA" strokeWidth="2.2" fill="none">
            <path d="M -40,85 L 960,65" />
            <path d="M -40,158 L 960,148" />
            <path d="M -40,238 L 960,252" />
            <path d="M -40,318 L 960,305" />
            <path d="M -40,455 L 960,442" />
            <path d="M 88,-40 L 118,580" />
            <path d="M 218,-40 L 195,580" />
            <path d="M 348,-40 L 372,580" />
            <path d="M 488,-40 L 468,580" />
            <path d="M 618,-40 L 642,580" />
            <path d="M 758,-40 L 736,580" />
            <path d="M 855,-40 L 878,580" />
          </g>

          {/* Major Arterial Highways & Boulevards (Cased Cartographic Roads) */}
          <g stroke="#D3D8E0" strokeWidth="9.5" fill="none" strokeLinecap="round">
            <path d="M -60,210 Q 260,195 515,235 T 980,190" />
            <path d="M 265,-50 Q 305,210 278,580" />
            <path d="M 575,-50 Q 545,230 612,580" />
            <path d="M 40,510 Q 420,330 890,55" />
          </g>
          <g stroke="#FFFFFF" strokeWidth="6.5" fill="none" strokeLinecap="round">
            <path d="M -60,210 Q 260,195 515,235 T 980,190" />
            <path d="M 265,-50 Q 305,210 278,580" />
            <path d="M 575,-50 Q 545,230 612,580" />
            <path d="M 40,510 Q 420,330 890,55" />
          </g>

          {/* Highway Interchange Roundabouts */}
          {[
            [288, 206],
            [561, 236],
            [562, 188],
          ].map(([rx, ry], idx) => (
            <g key={idx}>
              <circle cx={rx} cy={ry} r="8" fill="#FFFFFF" stroke="#CBD2DC" strokeWidth="2" />
              <circle cx={rx} cy={ry} r="3" fill="#DDE2E8" />
            </g>
          ))}

          {/* Understated Cartographic Sector Labels */}
          <g
            fill="#94A3B8"
            fontFamily="Inter, -apple-system, sans-serif"
            fontSize="10"
            fontWeight="700"
            letterSpacing="0.14em"
            opacity="0.72"
          >
            <text x="58" y="52">MIRPUR SECTOR</text>
            <text x="655" y="56">GULSHAN • BANANI</text>
            <text x="108" y="346">DHANMONDI</text>
            <text x="670" y="424">MOTIJHEEL FIN-HUB</text>
            <text x="385" y="292">TEJGAON LINK</text>
          </g>

          {/* 2. SYNDICATE CONNECTION ROUTES (CURVED DOT-TO-DOT VECTOR ARCS) */}
          {layoutResult.edges.map((edge, idx) => {
            const sx = edge.source.x;
            const sy = edge.source.y;
            const tx = edge.target.x;
            const ty = edge.target.y;

            // Gentle quadratic curve control point so parallel/nearby links look organic like transit/flight arcs
            const mx = (sx + tx) / 2;
            const my = (sy + ty) / 2;
            const dx = tx - sx;
            const dy = ty - sy;
            const len = Math.hypot(dx, dy) || 1;
            const offset = (idx % 2 === 0 ? 1 : -1) * Math.min(28, len * 0.12);
            const cx = mx - (dy / len) * offset;
            const cy = my + (dx / len) * offset;
            const dPath = `M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}`;

            const isPhishingLink =
              edge.relation === 'SHARED_PHISHING_URL' ||
              edge.source.data.node_type === 'URL' ||
              edge.target.data.node_type === 'URL';

            const isHighlighted =
              hoveredId === edge.source.id ||
              hoveredId === edge.target.id ||
              selectedId === edge.source.id ||
              selectedId === edge.target.id;

            return (
              <g key={edge.id}>
                {/* Subtle outer white halo casing so lines pop sharply over street roads */}
                <path
                  d={dPath}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={isHighlighted ? 7 : 5.5}
                  strokeLinecap="round"
                  opacity="0.9"
                />
                {/* Main vector route stroke */}
                <path
                  d={dPath}
                  fill="none"
                  stroke={isPhishingLink ? '#E11D2E' : '#111827'}
                  strokeWidth={isHighlighted ? 3.4 : 2.5}
                  strokeLinecap="round"
                  filter={isPhishingLink ? 'url(#routeGlowRed)' : undefined}
                />
                {/* Animated threat-pulse overlay on phishing infrastructure links */}
                {isPhishingLink && (
                  <path
                    d={dPath}
                    fill="none"
                    stroke="#FCA5A5"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    className="threat-flow-line"
                  />
                )}
                {/* Mid-route relationship micro-node */}
                {!isMapCompact && (
                  <circle
                    cx={0.25 * sx + 0.5 * cx + 0.25 * tx}
                    cy={0.25 * sy + 0.5 * cy + 0.25 * ty}
                    r="3"
                    fill="#FFFFFF"
                    stroke={isPhishingLink ? '#E11D2E' : '#111827'}
                    strokeWidth="1.8"
                  />
                )}
              </g>
            );
          })}

          {/* 3. GROUND ANCHOR PINS + PULSING RADAR RINGS + FLOATING CALLOUT PILLS */}
          {layoutResult.nodes.map((node) => {
            const d = node.data;
            const isUrl = d.node_type === 'URL';
            const isScript = d.node_type === 'SCRIPT_CLUSTER';
            const isHighRisk = d.severity === 'RED' || isUrl;
            const isWarning = d.severity === 'ORANGE';
            const isActive = selectedId === node.id || hoveredId === node.id || d.is_focus;

            const pinColor = isUrl
              ? '#E11D2E'
              : isHighRisk
              ? '#0B0B0B'
              : isWarning
              ? '#D97706'
              : isScript
              ? '#334155'
              : '#059669';

            const pillBg = isUrl
              ? '#E11D2E'
              : isHighRisk
              ? '#0B0B0B'
              : isWarning
              ? '#18181B'
              : isScript
              ? '#334155'
              : '#065F46';

            const statusDotColor = isUrl
              ? '#FFFFFF'
              : isHighRisk
              ? '#E11D2E'
              : isWarning
              ? '#F59E0B'
              : '#34D399';

            const labelText = String(d.label || '');
            const subBadge = isUrl
              ? 'PHISHING'
              : d.independent_reports > 0
              ? `${d.independent_reports}R`
              : d.severity === 'ORANGE'
              ? '0-DAY'
              : '';

            const fullDisplay = subBadge && !isMapCompact ? `${labelText} · ${subBadge}` : labelText;
            const pillW = Math.max(108, fullDisplay.length * 7.4 + 34);
            const pillH = isMapCompact ? 30 : 32;
            const pillYOffset = isMapCompact ? -36 : -40;

            return (
              <g
                key={node.id}
                data-node-pill="true"
                transform={`translate(${node.x}, ${node.y})`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(node.id);
                  if (onSelectNode) onSelectNode(d);
                }}
              >
                {/* Pulsing radar ring on high-risk / phishing / focus pins */}
                {(isHighRisk || isWarning || d.is_focus) && (
                  <circle
                    cx="0"
                    cy="0"
                    r="13"
                    fill="none"
                    stroke={isUrl || d.severity === 'RED' ? '#E11D2E' : '#D97706'}
                    strokeWidth="2.2"
                    className="radar-pulse"
                  />
                )}

                {/* Ground shadow ellipse */}
                <ellipse cx="0" cy="3" rx="7" ry="3.2" fill="#0F172A" opacity="0.22" />

                {/* Vertical pointer stem from ground dot up to floating callout pill */}
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2={pillYOffset + pillH / 2}
                  stroke={isUrl ? '#E11D2E' : '#111111'}
                  strokeWidth="2"
                />

                {/* Crisp map anchor pin dot */}
                <circle
                  cx="0"
                  cy="0"
                  r={isActive ? 7.5 : 6.2}
                  fill={pinColor}
                  stroke="#FFFFFF"
                  strokeWidth="2.6"
                />

                {/* Floating High-Contrast Callout Pill */}
                <g
                  transform={`translate(${-pillW / 2}, ${pillYOffset - pillH / 2})`}
                  filter="url(#pinPillShadow)"
                >
                  <rect
                    x="0"
                    y="0"
                    width={pillW}
                    height={pillH}
                    rx="8"
                    fill={pillBg}
                    stroke={isActive ? '#FFFFFF' : isHighRisk && !isUrl ? '#E11D2E' : '#FFFFFF'}
                    strokeWidth={isActive ? '2.2' : '1.4'}
                  />
                  {/* Tiny pointer triangle under pill */}
                  <polygon
                    points={`${pillW / 2 - 5},${pillH} ${pillW / 2 + 5},${pillH} ${pillW / 2},${pillH + 5}`}
                    fill={pillBg}
                  />
                  {/* Leading indicator dot */}
                  <circle cx="13" cy={pillH / 2} r="3.6" fill={statusDotColor} />
                  {/* Crisp White Callout Label */}
                  <text
                    x="23"
                    y={pillH / 2 + 4}
                    fill="#FFFFFF"
                    fontFamily="Inter, -apple-system, sans-serif"
                    fontSize={isMapCompact ? '11.5' : '12'}
                    fontWeight="800"
                    letterSpacing="-0.01em"
                  >
                    {fullDisplay}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Top-Left Live Radar Legend Chip (shown in full / radar preview modes) */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2.5 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm border border-zinc-200/80 text-[10px] font-extrabold text-zinc-800">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-black inline-block" /> Mule ID
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-crimson inline-block" /> Phishing URL
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" /> Zero-Day
        </span>
      </div>

      {/* Bottom-Right Map Zoom & Recenter Controls */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 bg-white/95 backdrop-blur-sm p-1 rounded-xl shadow-sm border border-zinc-200/80">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.2).toFixed(2)))}
          title="Zoom In"
          className="w-7 h-7 rounded-lg hover:bg-surface flex items-center justify-center text-black"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.65, +(z - 0.2).toFixed(2)))}
          title="Zoom Out"
          className="w-7 h-7 rounded-lg hover:bg-surface flex items-center justify-center text-black"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          title="Reset Map View"
          className="w-7 h-7 rounded-lg hover:bg-surface flex items-center justify-center text-black"
        >
          <LocateFixed className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
