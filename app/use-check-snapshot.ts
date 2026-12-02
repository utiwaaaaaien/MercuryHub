"use client";

import { useEffect, useRef, useState } from "react";
import { parseCheckSnapshot } from "@/lib/check-snapshot";
import sites from "@/lib/sites.json";

const REFRESH_MS = 30 * 60_000;
const REQUEST_TIMEOUT_MS = 10_000;
const siteIds = sites.map(site => site.id);

export function useCheckSnapshot() {
  const [snapshot, setSnapshot] = useState<ReturnType<typeof parseCheckSnapshot> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const retry = useRef<(() => void) | null>(null);

  useEffect(() => {
    let active = true;
    let inFlight: AbortController | null = null;
    let lastFetchedAt = 0;

    async function loadSnapshot() {
      if (!active || inFlight) return;
      const controller = new AbortController();
      inFlight = controller;
      const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      setLoading(true);
      try {
        const response = await fetch("./checks.json", { cache: "no-cache", signal: controller.signal });
        if (!response.ok) throw new Error("检测结果未发布");
        const next = parseCheckSnapshot(await response.json(), siteIds);
        if (!active) return;
        setSnapshot(previous => {
          if (!previous) return next;
          const difference = Date.parse(next.generatedAt) - Date.parse(previous.generatedAt);
          return difference > 0 || (difference === 0 && next.missingCount <= previous.missingCount) ? next : previous;
        });
        setError(false);
      } catch {
        if (active) setError(true);
      } finally {
        window.clearTimeout(timeout);
        inFlight = null;
        lastFetchedAt = Date.now();
        if (active) {
          setNow(lastFetchedAt);
          setLoading(false);
        }
      }
    }

    function refreshIfVisible() {
      const currentTime = Date.now();
      setNow(currentTime);
      if (document.visibilityState === "visible" && currentTime - lastFetchedAt >= REFRESH_MS) void loadSnapshot();
    }

    retry.current = () => { void loadSnapshot(); };
    void loadSnapshot();
    const timer = window.setInterval(refreshIfVisible, 60_000);
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      active = false;
      retry.current = null;
      inFlight?.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, []);

  return { snapshot, loading, error, now, retry };
}
