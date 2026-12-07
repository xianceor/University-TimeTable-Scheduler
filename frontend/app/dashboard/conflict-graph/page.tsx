"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { api } from "@/lib/api";
import { ConflictGraph, GraphNode, GraphEdge } from "@/lib/types";
import {
  Network, Cpu, ShieldCheck, Info, Share2, Activity,
  ZoomIn, ZoomOut, RefreshCw, Filter, Download, Maximize2, Sparkles, Layers
} from "lucide-react";

export default function ConflictGraphPage() {
  const [graphData, setGraphData] = useState<ConflictGraph | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  
  // Controls & Filters
  const [layoutMode, setLayoutMode] = useState<"force" | "cluster" | "concentric">("cluster");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [minDegreeFilter, setMinDegreeFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [spacingScale, setSpacingScale] = useState<number>(1.4);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);

  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    api.getConflictGraph()
      .then((data) => {
        setGraphData(data);
        if (data.nodes.length > 0) setSelectedNode(data.nodes[0]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Filtered nodes and edges
  const filteredData = useMemo(() => {
    if (!graphData) return { nodes: [], edges: [], departments: [] };

    const departments = Array.from(new Set(graphData.nodes.map((n) => n.department)));

    let nodes = graphData.nodes.filter((n) => {
      const matchesDept = departmentFilter === "ALL" || n.department === departmentFilter;
      const matchesDegree = n.degree >= minDegreeFilter;
      const matchesSearch =
        !searchQuery ||
        n.course_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.course_name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesDept && matchesDegree && matchesSearch;
    });

    const nodeIds = new Set(nodes.map((n) => n.id));
    let edges = graphData.edges.filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target));

    return { nodes, edges, departments };
  }, [graphData, departmentFilter, minDegreeFilter, searchQuery]);

  // Layout Node Positions Calculation
  const nodePositions = useMemo(() => {
    const pos: Record<string, { x: number; y: number; color: string }> = {};
    const nodes = filteredData.nodes;
    const total = nodes.length;
    if (total === 0) return pos;

    const baseWidth = 950 * spacingScale;
    const baseHeight = 650 * spacingScale;
    const cx = baseWidth / 2;
    const cy = baseHeight / 2;

    const deptColors: Record<string, string> = {
      "Computer Science": "#2563EB", // Blue
      "Electrical Eng": "#D97706",    // Amber
      "Mechanical Eng": "#10B981",    // Emerald
      "Management": "#8B5CF6",        // Purple
      "Humanities": "#EC4899",        // Pink
    };

    const getColor = (dept: string, idx: number) => {
      if (deptColors[dept]) return deptColors[dept];
      const fallbackColors = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899", "#6366F1"];
      return fallbackColors[idx % fallbackColors.length];
    };

    if (layoutMode === "cluster") {
      const depts = filteredData.departments;
      const deptClusters: Record<string, GraphNode[]> = {};
      nodes.forEach((n) => {
        if (!deptClusters[n.department]) deptClusters[n.department] = [];
        deptClusters[n.department].push(n);
      });

      const clusterCount = depts.length || 1;
      const clusterRadius = 260 * spacingScale;

      depts.forEach((d, dIdx) => {
        const clusterAngle = (dIdx / clusterCount) * 2 * Math.PI - Math.PI / 2;
        const clusterCx = cx + clusterRadius * Math.cos(clusterAngle);
        const clusterCy = cy + clusterRadius * Math.sin(clusterAngle);

        const deptNodes = deptClusters[d] || [];
        const innerRadius = Math.max(70, deptNodes.length * 14 * spacingScale);

        deptNodes.forEach((node, nIdx) => {
          const nodeAngle = (nIdx / deptNodes.length) * 2 * Math.PI;
          pos[node.id] = {
            x: clusterCx + innerRadius * Math.cos(nodeAngle),
            y: clusterCy + innerRadius * Math.sin(nodeAngle),
            color: getColor(d, dIdx),
          };
        });
      });
    } else if (layoutMode === "concentric") {
      const sortedByDegree = [...nodes].sort((a, b) => b.degree - a.degree);
      const highDegree = sortedByDegree.filter((n) => n.degree >= 4);
      const medDegree = sortedByDegree.filter((n) => n.degree >= 2 && n.degree < 4);
      const lowDegree = sortedByDegree.filter((n) => n.degree < 2);

      const assignOrbit = (group: GraphNode[], orbitRadius: number) => {
        group.forEach((node, idx) => {
          const angle = (idx / (group.length || 1)) * 2 * Math.PI - Math.PI / 2;
          pos[node.id] = {
            x: cx + orbitRadius * Math.cos(angle),
            y: cy + orbitRadius * Math.sin(angle),
            color: getColor(node.department, filteredData.departments.indexOf(node.department)),
          };
        });
      };

      assignOrbit(highDegree, 110 * spacingScale);
      assignOrbit(medDegree, 230 * spacingScale);
      assignOrbit(lowDegree, 350 * spacingScale);
    } else {
      const orbitRadius = Math.min(cx, cy) - 90;
      nodes.forEach((node, idx) => {
        const angle = (idx / total) * 2 * Math.PI - Math.PI / 2;
        const jitter = (idx % 2 === 0 ? 1 : -1) * (30 * spacingScale);
        pos[node.id] = {
          x: cx + (orbitRadius + jitter) * Math.cos(angle),
          y: cy + (orbitRadius + jitter) * Math.sin(angle),
          color: getColor(node.department, filteredData.departments.indexOf(node.department)),
        };
      });
    }

    return pos;
  }, [filteredData, layoutMode, spacingScale]);

  const handleDownloadSVG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);
    const downloadLink = document.createElement("a");
    downloadLink.href = svgUrl;
    downloadLink.download = `Layer1_Conflict_Graph_${layoutMode}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  if (loading || !graphData) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-slate-500 space-y-3">
        <Activity className="w-8 h-8 text-blue-600 animate-spin" />
        <span className="text-sm font-semibold">Constructing Layer 1 Enrollment Conflict Graph...</span>
      </div>
    );
  }

  const canvasWidth = 950 * spacingScale;
  const canvasHeight = 650 * spacingScale;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold mb-2 border border-blue-500/30">
            <Network className="w-4 h-4 text-blue-400" />
            <span>Layer 1: Graph Theory Conflict Topology</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Enrollment Conflict Graph G = (V, E)</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Visualizing course session conflicts. Nodes represent academic courses, and edges denote shared student enrollments that prevent simultaneous time-slot assignment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-800/80 border border-slate-700/80 px-4 py-2 rounded-xl text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Max Graph Degree</span>
            <span className="text-base font-bold text-emerald-400">{graphData.max_degree} Edges</span>
          </div>
          <div className="bg-slate-800/80 border border-slate-700/80 px-4 py-2 rounded-xl text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Chromatic Bound</span>
            <span className="text-base font-bold text-blue-400">k ≥ {graphData.chromatic_number_lower_bound} Slots</span>
          </div>
          <button
            onClick={handleDownloadSVG}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md hover:shadow-blue-500/30"
          >
            <Download className="w-4 h-4" />
            <span>Download SVG for Journal</span>
          </button>
        </div>
      </div>

      {/* Control Toolbar */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        {/* Layout Modes */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5 mr-1">
            <Layers className="w-3.5 h-3.5 text-blue-600" />
            <span>Layout Mode:</span>
          </span>
          <button
            onClick={() => setLayoutMode("cluster")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              layoutMode === "cluster"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Department Clusters
          </button>
          <button
            onClick={() => setLayoutMode("concentric")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              layoutMode === "concentric"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Degree Orbits
          </button>
          <button
            onClick={() => setLayoutMode("force")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              layoutMode === "force"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Spacious Outer Ring
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="ALL">All Departments</option>
            {filteredData.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700">
            <span>Spacing:</span>
            <input
              type="range"
              min="1.0"
              max="2.2"
              step="0.2"
              value={spacingScale}
              onChange={(e) => setSpacingScale(parseFloat(e.target.value))}
              className="w-24 accent-blue-600"
            />
            <span className="text-[10px] font-bold text-slate-500">{spacingScale.toFixed(1)}x</span>
          </div>

          <input
            type="text"
            placeholder="Search course code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-44"
          />
        </div>
      </div>

      {/* Main Canvas & Inspector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col items-center justify-center relative overflow-hidden min-h-[580px]">
          <div className="absolute top-4 left-4 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-3 rounded-xl shadow-lg z-10 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Active Graph Legend
            </span>
            {filteredData.departments.map((d) => {
              const node = filteredData.nodes.find((n) => n.department === d);
              const color = node ? nodePositions[node.id]?.color || "#3B82F6" : "#3B82F6";
              return (
                <div key={d} className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                  <span className="font-medium text-[11px]">{d}</span>
                </div>
              );
            })}
          </div>

          <div className="w-full h-full overflow-auto flex items-center justify-center p-4">
            <svg
              ref={svgRef}
              width={canvasWidth * zoomLevel}
              height={canvasHeight * zoomLevel}
              viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
              className="transition-all duration-300"
            >
              <defs>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {filteredData.edges.map((edge, idx) => {
                const pos1 = nodePositions[edge.source];
                const pos2 = nodePositions[edge.target];
                if (!pos1 || !pos2) return null;

                const isSelected =
                  selectedNode && (selectedNode.id === edge.source || selectedNode.id === edge.target);

                return (
                  <line
                    key={idx}
                    x1={pos1.x}
                    y1={pos1.y}
                    x2={pos2.x}
                    y2={pos2.y}
                    stroke={isSelected ? "#38BDF8" : "#334155"}
                    strokeWidth={isSelected ? 2.5 : 1}
                    strokeOpacity={isSelected ? 0.9 : 0.45}
                    strokeDasharray={isSelected ? "none" : "3,3"}
                  />
                );
              })}

              {filteredData.nodes.map((node) => {
                const pos = nodePositions[node.id];
                if (!pos) return null;

                const isSelected = selectedNode?.id === node.id;
                const radius = isSelected ? 26 : Math.max(18, 14 + node.degree * 2);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedNode(node)}
                    className="cursor-pointer group"
                  >
                    {isSelected && (
                      <circle
                        r={radius + 8}
                        className="fill-sky-400/20 animate-pulse stroke-sky-400/50 stroke-1"
                      />
                    )}

                    <circle
                      r={radius}
                      fill={pos.color}
                      stroke={isSelected ? "#FFFFFF" : "#1E293B"}
                      strokeWidth={isSelected ? 3 : 2}
                      className="transition-all duration-200 group-hover:scale-110 shadow-lg"
                      filter={isSelected ? "url(#glow)" : undefined}
                    />

                    <text
                      textAnchor="middle"
                      dy=".35em"
                      fill="#FFFFFF"
                      className="text-[11px] font-bold tracking-tight pointer-events-none drop-shadow-md"
                    >
                      {node.course_code.replace("-", "")}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Node Detail Inspector
              </span>
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                {filteredData.nodes.length} Nodes Shown
              </span>
            </div>

            {selectedNode ? (
              <div className="space-y-4">
                <div>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200 inline-block mb-1">
                    {selectedNode.course_code}
                  </span>
                  <h3 className="font-bold text-base text-slate-900 leading-snug">{selectedNode.course_name}</h3>
                  <p className="text-xs font-medium text-slate-500 mt-1">Department: {selectedNode.department}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase block">Conflict Degree</span>
                    <span className="text-lg font-bold text-slate-800">{selectedNode.degree} Edges</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase block">Enrolled Students</span>
                    <span className="text-lg font-bold text-slate-800">{selectedNode.enrolled_students}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <span className="text-xs font-bold text-slate-700 block">Shared Student Conflicts ({selectedNode.degree}):</span>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                    {graphData.edges
                      .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
                      .map((edge, idx) => {
                        const otherId = edge.source === selectedNode.id ? edge.target : edge.source;
                        const otherNode = graphData.nodes.find((n) => n.id === otherId);
                        return (
                          <div
                            key={idx}
                            className="p-2.5 bg-slate-50 border border-slate-200/60 rounded-xl flex items-center justify-between text-xs hover:border-blue-300 transition-colors"
                          >
                            <div>
                              <span className="font-bold text-slate-800 block">{otherNode?.course_code}</span>
                              <span className="text-[10px] text-slate-500">{otherNode?.course_name}</span>
                            </div>
                            <span className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded-md text-slate-600 font-semibold shadow-2xs">
                              {edge.shared_groups.join(", ")}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">Click any course node on the canvas to view detailed node relationships.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
