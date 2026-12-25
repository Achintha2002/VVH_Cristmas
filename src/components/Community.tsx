"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { CommunityStore } from "@/app/api/community/route";

const Community = createContext<CommunityStore | null>(null);
export const useCommunity = () => useContext(Community);

export async function postCommunity(body: Record<string, string | string[]>): Promise<CommunityStore> {
  const response = await fetch("/api/community", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const reason = await response.json().catch(() => null);
    throw new Error(reason?.error || "Unable to save. Please try again.");
  }
  const { store } = await response.json();
  window.dispatchEvent(new CustomEvent("community-saved", { detail: store }));
  return store;
}

export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<CommunityStore | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let pending: AbortController | undefined;
    let timer: number;
    const cancel = () => {
      clearTimeout(timer);
      pending?.abort();
    };
    const refresh = async () => {
      cancel();
      if (document.hidden) return;
      const controller = new AbortController();
      pending = controller;
      let delay = 15000;
      try {
        const response = await fetch("/api/community", {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (!response.ok) throw new Error();
        const snapshot = await response.json();
        if (!controller.signal.aborted) { setStore(snapshot); setOffline(false); }
      } catch {
        if (!controller.signal.aborted) setOffline(true);
        delay = 30000;
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(refresh, delay);
      }
    };
    const saved = (event: Event) => {
      setStore((event as CustomEvent<CommunityStore>).detail);
      setOffline(false);
      cancel();
      timer = window.setTimeout(refresh, 15000);
    };
    void refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("community-saved", saved);
    return () => {
      cancel();
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("community-saved", saved);
    };
  }, []);
  return <Community.Provider value={store}>
    {offline && <p role="alert" className="bg-amber-100 p-3 text-center text-sm text-amber-950">
      Team data is unavailable. Check your connection or contact the organiser. Retrying automatically.
    </p>}
    {children}
  </Community.Provider>;
}
