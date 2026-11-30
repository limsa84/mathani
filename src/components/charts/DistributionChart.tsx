"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as echarts from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent, DataZoomComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { useThemeColors } from "./useThemeColors";

echarts.use([BarChart, GridComponent, TooltipComponent, DataZoomComponent, CanvasRenderer]);

type SurahMeta = { id: number; name_translit: string; name_ar: string; revelation_order: number; word_count: number; revelation_type: string };

// Carte des occurrences : répartition dans les 114 sourates.
export function DistributionChart({ counts, surahs, label }: { counts: { surah_id: number; occurrences: number }[]; surahs: SurahMeta[]; label: string }) {
  const el = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const colors = useThemeColors();
  const [order, setOrder] = useState<"mushaf" | "revelation">("mushaf");
  const [mode, setMode] = useState<"raw" | "density">("raw");

  const rows = useMemo(() => {
    const m = new Map(counts.map((c) => [c.surah_id, Number(c.occurrences)]));
    const list = surahs.map((s) => ({ ...s, n: m.get(s.id) ?? 0 }));
    if (order === "revelation") list.sort((a, b) => a.revelation_order - b.revelation_order);
    return list;
  }, [counts, surahs, order]);

  useEffect(() => {
    if (!el.current || !colors) return;
    const chart = echarts.init(el.current, undefined, { renderer: "canvas" });
    chart.setOption({
      animationDuration: 500,
      grid: { left: 40, right: 12, top: 16, bottom: 48 },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: colors.surface,
        borderColor: colors.line,
        textStyle: { color: colors.ink },
        formatter: (p: { dataIndex: number }[]) => {
          const r = rows[p[0].dataIndex];
          const val = mode === "raw" ? `${r.n} occurrence(s)` : `${((r.n / r.word_count) * 1000).toFixed(2)} ‰ des mots`;
          return `<b>${r.id}. ${r.name_translit}</b> <span style="font-family:Amiri">${r.name_ar}</span><br/>${val}<br/><span style="opacity:.7">${r.revelation_type === "Meccan" ? "mecquoise" : "médinoise"} · ordre de révélation ${r.revelation_order}</span>`;
        },
      },
      xAxis: {
        type: "category",
        data: rows.map((r) => String(r.id)),
        axisLabel: { color: colors.muted, interval: 9 },
        axisLine: { lineStyle: { color: colors.line } },
        name: order === "mushaf" ? "Sourates (ordre du muṣḥaf)" : "Sourates (ordre de révélation, Tanzil)",
        nameLocation: "middle",
        nameGap: 30,
        nameTextStyle: { color: colors.muted },
      },
      yAxis: { type: "value", axisLabel: { color: colors.muted }, splitLine: { lineStyle: { color: colors.line } } },
      dataZoom: [{ type: "inside" }],
      series: [{
        type: "bar",
        data: rows.map((r) => ({
          value: mode === "raw" ? r.n : Number(((r.n / r.word_count) * 1000).toFixed(3)),
          itemStyle: { color: r.revelation_type === "Meccan" ? colors.copper : colors.gold, borderRadius: [2, 2, 0, 0] },
        })),
        barCategoryGap: "18%",
      }],
    });
    chart.on("click", (p) => router.push(`/sourate/${rows[p.dataIndex].id}`));
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el.current);
    return () => { ro.disconnect(); chart.dispose(); };
  }, [rows, colors, mode, order, router]);

  const total = counts.reduce((a, c) => a + Number(c.occurrences), 0);
  const present = counts.filter((c) => Number(c.occurrences) > 0).length;

  return (
    <figure className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <figcaption className="text-sm text-muted">
          <b className="text-ink">{label}</b> : {total.toLocaleString("fr-FR")} occurrences dans {present} sourate(s) sur 114.
          <span className="ml-2 inline-flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-sm bg-copper" />mecquoise</span>
          <span className="ml-2 inline-flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-sm bg-gold" />médinoise</span>
        </figcaption>
        <div className="flex gap-2 text-xs" role="group" aria-label="Options du graphique">
          <button type="button" className={`chip ${order === "mushaf" ? "!text-ink !border-gold" : ""}`} onClick={() => setOrder("mushaf")}>Ordre du muṣḥaf</button>
          <button type="button" className={`chip ${order === "revelation" ? "!text-ink !border-gold" : ""}`} onClick={() => setOrder("revelation")}>Ordre de révélation</button>
          <button type="button" className={`chip ${mode === "raw" ? "!text-ink !border-gold" : ""}`} onClick={() => setMode("raw")}>Effectifs</button>
          <button type="button" className={`chip ${mode === "density" ? "!text-ink !border-gold" : ""}`} onClick={() => setMode("density")}>Densité ‰</button>
        </div>
      </div>
      <div ref={el} className="mt-3 h-64 w-full" role="img" aria-label={`Répartition de ${label} dans les 114 sourates`} />
      <p className="mt-2 text-xs text-muted">
        Méthode : comptage des occurrences (tokens du texte Tanzil uthmani 1.1) rattachées à l’entrée via la morphologie du Quranic Arabic Corpus v0.4.
        La densité rapporte ce nombre au total de mots de la sourate (‰). Cliquer sur une barre ouvre la sourate.
      </p>
    </figure>
  );
}
