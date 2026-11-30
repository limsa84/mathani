"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as d3 from "d3";
import { useThemeColors } from "./useThemeColors";

type P = { occurrence_id: number; surah_id: number; ayah: number; word_position: number; verse_word_count: number; surah_verse_count: number };

// Carte positionnelle : place relative de chaque occurrence dans sa sourate
// (axe vertical : début -> fin de sourate) pour les 114 sourates.
export function PositionMap({ points, label }: { points: P[]; label: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const router = useRouter();
  const colors = useThemeColors();
  const [tip, setTip] = useState<P | null>(null);

  useEffect(() => {
    if (!ref.current || !colors) return;
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();
    const W = ref.current.clientWidth || 800;
    const H = 300;
    const m = { l: 44, r: 10, t: 10, b: 34 };
    const x = d3.scaleLinear().domain([0.5, 114.5]).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([0, 1]).range([m.t, H - m.b]);
    svg.append("g").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues([1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 114]).tickFormat(d3.format("d")))
      .call((g) => g.selectAll("text,line,path").attr("stroke", null).attr("fill", colors.muted).style("stroke", colors.line));
    svg.append("g").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).tickValues([0, 0.5, 1]).tickFormat((d) => (d === 0 ? "début" : d === 1 ? "fin" : "milieu")))
      .call((g) => g.selectAll("text").attr("fill", colors.muted)).call((g) => g.selectAll("line,path").style("stroke", colors.line));
    const rel = (p: P) => (p.surah_verse_count <= 1 ? 0.5 : (p.ayah - 1 + (p.word_position - 1) / Math.max(1, p.verse_word_count)) / p.surah_verse_count);
    svg.append("g").selectAll("circle").data(points).join("circle")
      .attr("cx", (p) => x(p.surah_id) + (Math.random() - 0.5) * 2.5)
      .attr("cy", (p) => y(rel(p)))
      .attr("r", points.length > 1500 ? 1.6 : 2.6)
      .attr("fill", colors.copper).attr("fill-opacity", 0.65)
      .style("cursor", "pointer")
      .on("mouseenter", (_, p) => setTip(p)).on("mouseleave", () => setTip(null))
      .on("click", (_, p) => router.push(`/occurrence/${p.occurrence_id}`));
  }, [points, colors, router]);

  return (
    <figure className="card relative p-4">
      <figcaption className="text-sm text-muted"><b className="text-ink">Carte positionnelle — {label}</b> : chaque point est une occurrence, placée selon sa sourate (horizontal) et sa position relative du début à la fin de la sourate (vertical).</figcaption>
      <svg ref={ref} className="mt-3 w-full" style={{ height: 300 }} role="img" aria-label={`Positions des occurrences de ${label}`} />
      {tip && (
        <div className="pointer-events-none absolute right-4 top-4 rounded-lg border border-line bg-surface p-2 text-xs shadow">
          {tip.surah_id}:{tip.ayah} — mot {tip.word_position}/{tip.verse_word_count}
        </div>
      )}
      <p className="mt-1 text-xs text-muted">Position relative = (verset − 1 + (rang du mot − 1) / mots du verset) / nombre de versets. Visualisation descriptive : elle ne constitue pas, à elle seule, une preuve d’intention.</p>
    </figure>
  );
}
