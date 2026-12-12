"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Loader2, SearchX, AlertCircle } from "lucide-react";
import type { Building } from "@/lib/types";
import { BuildingView } from "./BuildingView";

const STAGES = ["Searching videos", "Filtering residents", "Watching videos", "Reading transcripts", "Building tags", "Checking the area"];

export function LiveSearch() {
  const q = useSearchParams().get("q") ?? "";
  const [stage, setStage] = useState(0);
  const [found, setFound] = useState<number | null>(null);
  const [b, setB] = useState<Building | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setB(null); setErr(null); setStage(0); setFound(null);
    (async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const reader = res.body!.getReader();
        const dec = new TextDecoder();
        let buf = "";
        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop()!;
          for (const l of lines) {
            if (!l) continue;
            const m = JSON.parse(l);
            if (m.type === "progress") { const i = STAGES.indexOf(m.stage); if (i >= 0) setStage(i); if (m.found != null) setFound(m.found); }
            if (m.type === "done") setB(m.building);
            if (m.type === "error") setErr(m.message);
          }
        }
      } catch {
        if (!cancelled) setErr("Connection lost. Please try again.");
      }
    })();
    return () => { cancelled = true; };
  }, [q]);

  if (b && b.videoCount > 0) return <BuildingView b={b} />;

  return (
    <main className="mx-auto max-w-lg px-5 pt-4">
      <Link href="/" className="inline-flex items-center gap-1 py-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} /> Search</Link>
      <h1 className="mt-2 font-display text-2xl font-bold">“{q}”</h1>
      {err ? (
        <div className="mt-6 rounded-2xl border border-watch/30 bg-watch-bg p-4 text-sm text-watch" role="alert">
          <p className="flex items-center gap-2 font-semibold"><AlertCircle size={16} /> {err}</p>
          <button onClick={() => location.reload()} className="mt-3 rounded-full bg-surface px-4 py-2 font-medium text-ink">Retry</button>
        </div>
      ) : b ? (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5 text-center">
          <SearchX className="mx-auto text-muted" size={32} />
          <p className="mt-3 font-semibold">No resident videos found yet</p>
          <p className="mt-1 text-sm text-muted">That doesn&apos;t mean anything is wrong — nobody has posted about it publicly. Try the area name instead.</p>
          <Link href="/" className="mt-4 inline-block rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white">Browse popular areas</Link>
        </div>
      ) : (
        <ol className="mt-6 space-y-3" aria-live="polite">
          {STAGES.map((s, i) => (
            <li key={s} className={`flex items-center gap-3 text-sm ${i > stage ? "text-muted" : ""}`}>
              {i < stage ? <Check size={18} className="text-good" /> : i === stage ? <Loader2 size={18} className="animate-spin text-accent" /> : <span className="h-[18px] w-[18px] rounded-full border border-line" />}
              {s}{i === stage && found != null ? ` · ${found} found` : ""}
            </li>
          ))}
          <li className="pt-4"><div className="skeleton h-32 rounded-2xl" /></li>
        </ol>
      )}
    </main>
  );
}
