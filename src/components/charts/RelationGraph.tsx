"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as d3 from "d3";
import { useThemeColors } from "./useThemeColors";

export type GraphNode = { id: string; label: string; type: "root" | "word" | "verse" | "surah" | "narration" | "discovery" | "occurrence"; href?: string; weight?: number; detail?: string; ar?: boolean };
export type GraphLink = { source: string; target: string; label?: string; weight?: number };

const TYPE_LABEL: Record<GraphNode["type"], string> = {
  root: "Racine", word: "Mot", verse: "Verset", surah: "Sourate", narration: "Narration", discovery: "Correspondance", occurrence: "Occurrence",
};

type SimNode = GraphNode & d3.SimulationNodeDatum;
type SimLink = d3.SimulationLinkDatum<SimNode> & { label?: string; weight?: number };

// Graphe des relations interactif : nœuds cliquables, déplaçables, zoom.
export function RelationGraph({ nodes, links, height = 460, caption }: { nodes: GraphNode[]; links: GraphLink[]; height?: number; caption?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const router = useRouter();
  const colors = useThemeColors();
  const [hover, setHover] = useState<GraphNode | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  const types = [...new Set(nodes.map((n) => n.type))];

  useEffect(() => {
    if (!ref.current || !colors) return;
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();
    const width = ref.current.clientWidth || 800;
    const visible = nodes.filter((n) => !hidden.has(n.type));
    const ids = new Set(visible.map((n) => n.id));
    const simNodes: SimNode[] = visible.map((n) => ({ ...n }));
    const simLinks: SimLink[] = links.filter((l) => ids.has(l.source) && ids.has(l.target)).map((l) => ({ ...l }));

    const fill: Record<GraphNode["type"], string> = {
      root: colors.copper, word: colors.gold, verse: colors.ink, surah: colors.muted, narration: colors.ok, discovery: colors.copper, occurrence: colors.gold,
    };
    const maxW = d3.max(simNodes, (n) => n.weight ?? 1) ?? 1;
    const radius = d3.scaleSqrt().domain([0, maxW]).range([7, 26]);

    const g = svg.append("g");
    svg.call(d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.3, 4]).on("zoom", (e) => g.attr("transform", e.transform.toString())));

    const link = g.append("g").attr("stroke", colors.line).attr("stroke-opacity", 0.9)
      .selectAll("line").data(simLinks).join("line")
      .attr("stroke-width", (d) => Math.max(1, Math.min(6, Math.sqrt(d.weight ?? 1))));
    const linkLabel = g.append("g").selectAll("text").data(simLinks.filter((l) => l.label)).join("text")
      .attr("font-size", 10).attr("fill", colors.muted).attr("text-anchor", "middle").text((d) => d.label ?? "");

    const node = g.append("g").selectAll<SVGGElement, SimNode>("g").data(simNodes).join("g")
      .attr("tabindex", 0).attr("role", "link").attr("aria-label", (d) => `${TYPE_LABEL[d.type]} ${d.label}`)
      .style("cursor", (d) => (d.href ? "pointer" : "default"))
      .on("click", (_, d) => d.href && router.push(d.href))
      .on("keydown", (e: KeyboardEvent, d) => { if (e.key === "Enter" && d.href) router.push(d.href); })
      .on("mouseenter focus", (_, d) => setHover(d))
      .on("mouseleave blur", () => setHover(null));

    node.append("circle")
      .attr("r", (d) => radius(d.weight ?? 1))
      .attr("fill", (d) => fill[d.type])
      .attr("fill-opacity", (d) => (d.type === "verse" ? 0.85 : 0.9))
      .attr("stroke", colors.surface).attr("stroke-width", 2);
    node.append("text")
      .text((d) => d.label)
      .attr("x", (d) => radius(d.weight ?? 1) + 4).attr("y", 4)
      .attr("font-size", (d) => (d.ar ? 17 : 12))
      .attr("font-family", (d) => (d.ar ? "Amiri, serif" : "inherit"))
      .attr("fill", colors.ink)
      .attr("paint-order", "stroke").attr("stroke", colors.bg).attr("stroke-width", 3);

    const sim = d3.forceSimulation(simNodes)
      .force("link", d3.forceLink<SimNode, SimLink>(simLinks).id((d) => d.id).distance(90).strength(0.4))
      .force("charge", d3.forceManyBody().strength(-260))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide<SimNode>().radius((d) => radius(d.weight ?? 1) + 14));

    node.call(d3.drag<SVGGElement, SimNode>()
      .on("start", (e, d) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
      .on("drag", (e, d) => { d.fx = e.x; d.fy = e.y; })
      .on("end", (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }));

    sim.on("tick", () => {
      link.attr("x1", (d) => (d.source as SimNode).x!).attr("y1", (d) => (d.source as SimNode).y!)
        .attr("x2", (d) => (d.target as SimNode).x!).attr("y2", (d) => (d.target as SimNode).y!);
      linkLabel.attr("x", (d) => (((d.source as SimNode).x! + (d.target as SimNode).x!) / 2)).attr("y", (d) => (((d.source as SimNode).y! + (d.target as SimNode).y!) / 2));
      node.attr("transform", (d) => `translate(${d.x},${d.y})`);
    });
    return () => { sim.stop(); };
  }, [nodes, links, colors, height, hidden, router]);

  return (
    <figure className="card relative overflow-hidden p-3">
      <div className="flex flex-wrap items-center gap-2 text-xs" role="group" aria-label="Couches visibles">
        {types.map((t) => (
          <button key={t} type="button" aria-pressed={!hidden.has(t)}
            className={`chip ${hidden.has(t) ? "opacity-50 line-through" : "!text-ink"}`}
            onClick={() => setHidden((h) => { const n = new Set(h); if (n.has(t)) n.delete(t); else n.add(t); return n; })}>
            {TYPE_LABEL[t]}
          </button>
        ))}
        <span className="ml-auto text-muted">Glisser pour déplacer · molette pour zoomer · clic pour ouvrir</span>
      </div>
      <svg ref={ref} className="mt-2 w-full" style={{ height }} role="img" aria-label={caption ?? "Graphe des relations"} />
      {hover && (
        <div className="pointer-events-none absolute bottom-3 left-3 max-w-sm rounded-lg border border-line bg-surface/95 p-3 text-sm shadow">
          <p className="text-xs uppercase tracking-wide text-muted">{TYPE_LABEL[hover.type]}</p>
          <p className={hover.ar ? "arabic text-xl" : "font-semibold"}>{hover.label}</p>
          {hover.detail && <p className="mt-1 text-muted">{hover.detail}</p>}
        </div>
      )}
      {caption && <figcaption className="mt-2 text-xs text-muted">{caption}</figcaption>}
    </figure>
  );
}
