"use client";
import { useSyncExternalStore } from "react";

export type ThemeColors = { ink: string; muted: string; line: string; copper: string; gold: string; surface: string; bg: string; ok: string; dark: boolean };

let cacheKey = "";
let cache: ThemeColors | null = null;

function snapshot(): ThemeColors {
  const key = document.documentElement.className;
  if (cache && key === cacheKey) return cache;
  const s = getComputedStyle(document.documentElement);
  const v = (n: string) => s.getPropertyValue(n).trim();
  cacheKey = key;
  cache = { ink: v("--ink"), muted: v("--muted"), line: v("--line"), copper: v("--copper"), gold: v("--gold"), surface: v("--surface"), bg: v("--bg"), ok: v("--ok"), dark: document.documentElement.classList.contains("dark") };
  return cache;
}

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

// Couleurs du thème courant, mises à jour lors du basculement clair/sombre
export function useThemeColors(): ThemeColors | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
