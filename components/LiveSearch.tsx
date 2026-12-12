"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Eye, FileText, Globe, Loader2, Search, SearchX, Tags, UsersRound, AlertCircle } from "lucide-react";
import type { Building } from "@/lib/types";
import { BuildingView } from "./BuildingView";
import { CompactAreaCard, type CardData } from "./Home";
import { WebPosts } from "./WebPosts";

const STAGES = [
  { label: "Searching videos", count: "videos found", Icon: Search },
  { label: "Filtering residents", count: "look like residents", Icon: UsersRound },
  { label: "Watching videos", count: "videos to review", Icon: Eye },
  { label: "Reading transcripts", count: "videos checked", Icon: FileText },
  { label: "Building tags", count: "resident videos", Icon: Tags },
  { label: "Trying resident-only search", count: "videos found", Icon: UsersRound },
  { label: "Reading web posts", count: "posts found", Icon: Globe },
];

export function LiveSearch({ nearby }: { nearby: CardData[] }) {
  const q = useSearchParams().get("q") ?? "";
  const [stage, setStage] = useState(0);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [b, setB] = useState<Building | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setB(null); setErr(null); setStage(0); setCounts({});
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
            if (m.type === "progress") {
              const i = STAGES.findIndex((item) => item.label === m.stage);
              if (i >= 0) {
                setStage((current) => Math.max(current, i));
                if (m.found != null) setCounts((current) => ({ ...current, [i]: m.found }));
              }
            }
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
      <Link href="/" className="inline-flex min-h-11 items-center gap-1 py-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} /> Search</Link>
      <h1 className="mt-2 font-display text-2xl font-bold">“{q}”</h1>
      {err ? (
        <div className="mt-6 rounded-2xl border border-watch/30 bg-watch-bg p-4 text-sm text-watch" role="alert">
          <p className="flex items-center gap-2 font-semibold"><AlertCircle size={16} /> {err}</p>
          <button onClick={() => location.reload()} className="mt-3 min-h-11 rounded-full bg-surface px-4 font-medium text-ink">Retry</button>
        </div>
      ) : b ? (
        <section className="mt-6" aria-labelledby="empty-title">
          <div className="rounded-[20px] border border-line bg-surface p-5 shadow-sm">
            <SearchX className="text-accent" size={28} aria-hidden="true" />
            <h2 id="empty-title" className="mt-3 font-display text-xl font-semibold">No resident videos yet</h2>
            {b.searchStats && (
              <p className="mt-2 text-sm leading-6 text-muted">
                We checked {b.searchStats.checked} public videos that mention “{q}”. {b.searchStats.adsOrAgents} were agents or ads, the rest weren&apos;t about living there.{b.searchStats.residentRetry ? " We also tried a resident-only search." : ""}
              </p>
            )}
          </div>
          <WebPosts posts={b.webPosts ?? []} />
          {nearby.length > 0 && (
            <div className="mt-6">
              <h3 className="font-display text-lg font-semibold">Try a nearby area</h3>
              <div className="no-scrollbar -mx-5 mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pb-2">
                {nearby.slice(0, 4).map((area, index) => (
                  <div key={area.slug} className="w-[82vw] max-w-[320px] shrink-0 snap-start">
                    <CompactAreaCard c={area} eagerThumbnail={index === 0} />
                  </div>
                ))}
              </div>
            </div>
          )}
          <Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-5 text-sm font-semibold text-ink transition hover:bg-bg">Back to search</Link>
        </section>
      ) : (
        <ol className="mt-6 space-y-1" aria-live="polite" aria-label="Search progress">
          {STAGES.map(({ label, count, Icon }, i) => (
            <li key={label} className={`flex min-h-14 items-center gap-3 rounded-2xl px-3 text-sm ${i === stage ? "bg-surface shadow-sm" : i < stage ? "text-ink" : "text-muted"}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${i < stage ? "bg-good-bg text-good" : i === stage ? "bg-accent/10 text-accent" : "bg-none-bg text-muted"}`}>
                {i < stage ? <Check size={18} aria-hidden="true" /> : i === stage ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Icon size={17} aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{label}</span>
                {counts[i] != null && <span className="mt-0.5 block text-xs text-muted">{counts[i]} {count}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
