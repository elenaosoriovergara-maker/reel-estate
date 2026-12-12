"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Search, Sparkles, Video as VideoIcon } from "lucide-react";
import type { TagState } from "@/lib/types";
import { TAG_BY_ID } from "@/lib/tags";
import { DEALBREAKERS } from "@/lib/dealbreakers";
import { Icon } from "./Icon";

export interface CardData {
  slug: string;
  name: string;
  area: string;
  kind: "area" | "building";
  videoCount: number;
  coverThumbnail: string | null;
  lowData: boolean;
  tags: { tagId: string; state: TagState; videoCount: number }[];
}

const EMPTY_FOCUS = new Set<string>();

export function CompactAreaCard({ c, focusTags = EMPTY_FOCUS, eagerThumbnail = false }: { c: CardData; focusTags?: Set<string>; eagerThumbnail?: boolean }) {
  const goodTags = c.tags
    .filter((tag) => tag.state === "good")
    .sort((a, b) => Number(focusTags.has(b.tagId)) - Number(focusTags.has(a.tagId)) || b.videoCount - a.videoCount)
    .slice(0, 3);

  return (
    <Link
      href={`/b/${c.slug}`}
      className="group flex min-h-[88px] items-center gap-3 rounded-[20px] border border-line bg-surface p-2.5 shadow-sm transition hover:shadow-md"
    >
      <span className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-2xl bg-none-bg">
        {c.coverThumbnail && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.coverThumbnail} alt="" loading={eagerThumbnail ? "eager" : "lazy"} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-sm font-semibold leading-tight">{c.name}</span>
        <span className="mt-0.5 block text-xs text-muted">{c.videoCount === 0 ? "No resident videos yet" : `${c.videoCount} resident ${c.videoCount === 1 ? "video" : "videos"}`}</span>
        {goodTags.length > 0 && (
          <span className="mt-2 flex flex-wrap gap-x-2 gap-y-1" aria-label="Positive resident signals">
            {goodTags.map((tag) => (
              <span key={tag.tagId} className="inline-flex items-center gap-1 text-[10px] font-medium text-good">
                <Icon name={TAG_BY_ID[tag.tagId].icon} size={12} /> {TAG_BY_ID[tag.tagId].label}
              </span>
            ))}
          </span>
        )}
      </span>
    </Link>
  );
}

export function Home({ cards }: { cards: CardData[] }) {
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const focusTags = useMemo(() => new Set<string>(focus ? DEALBREAKERS.find((d) => d.id === focus)?.tags ?? [] : []), [focus]);
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return cards.filter((c) => `${c.name} ${c.area}`.toLowerCase().includes(s)).slice(0, 6);
  }, [q, cards]);
  const areas = useMemo(() => cards.filter((card) => card.kind === "area"), [cards]);
  const mostTalked = [...areas].filter((card) => card.videoCount > 0).sort((a, b) => b.videoCount - a.videoCount).slice(0, 5);
  const sorted = useMemo(() => {
    const happy = areas.filter((card) => card.tags.some((tag) => tag.state === "good"));
    if (!focus) return happy;
    const score = (card: CardData) => card.tags.filter((tag) => focusTags.has(tag.tagId) && tag.state !== "none").length;
    return [...happy].sort((a, b) => score(b) - score(a) || b.videoCount - a.videoCount);
  }, [areas, focus, focusTags]);
  const happySlugs = new Set(sorted.map((card) => card.slug));
  const lowDataAreas = areas
    .filter((card) => (card.videoCount === 0 || card.lowData) && !happySlugs.has(card.slug))
    .sort((a, b) => a.videoCount - b.videoCount);

  const go = () => {
    if (active >= 0 && matches[active]) return router.push(`/b/${matches[active].slug}`);
    const exact = cards.find((c) => [c.name, c.area].some((n) => n.toLowerCase() === q.trim().toLowerCase()));
    if (exact) return router.push(`/b/${exact.slug}`);
    if (q.trim().length > 1) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <main className="mx-auto max-w-5xl px-5 pb-10 pt-8">
      <header>
        <p className="inline-flex items-center gap-2 font-display text-sm font-bold tracking-tight text-accent">
          <Building2 size={17} strokeWidth={2.5} /> Reel Estate
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-[2.55rem] font-bold leading-[1.04] tracking-tight sm:text-6xl">
          See the building before you sign.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted sm:text-base">
          Compare what residents show in public videos with what listings promise.
        </p>
      </header>

      <form className="relative mt-6" role="search" onSubmit={(e) => { e.preventDefault(); go(); }}>
        <label htmlFor="q" className="sr-only">Search a building or area</label>
        <Search className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" size={20} aria-hidden="true" />
        <input
          id="q"
          value={q}
          onChange={(e) => { setQ(e.target.value); setActive(-1); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, matches.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
          }}
          role="combobox"
          aria-expanded={matches.length > 0}
          aria-controls="suggestions"
          aria-activedescendant={active >= 0 ? `s-${active}` : undefined}
          autoComplete="off"
          placeholder="e.g. Dubai Marina, Princess Tower, JVC"
          className="min-h-14 w-full rounded-full border border-line bg-surface py-4 pl-12 pr-28 text-base shadow-md outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
        <button type="submit" className="absolute right-1.5 top-1/2 min-h-11 -translate-y-1/2 rounded-full bg-accent px-5 text-sm font-semibold text-white transition hover:bg-accent/90">Search</button>
        {q.trim().length > 0 && (
          <ul id="suggestions" role="listbox" className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
            {matches.map((c, i) => (
              <li key={c.slug} id={`s-${i}`} role="option" aria-selected={i === active}>
                <Link href={`/b/${c.slug}`} className={`flex min-h-12 items-center justify-between px-4 py-3 text-sm hover:bg-bg ${i === active ? "bg-bg" : ""}`}>
                  <span><span className="font-medium">{c.name}</span> <span className="text-muted">· {c.kind === "area" ? "Area" : c.area}</span></span>
                  <span className="text-xs text-muted">{c.videoCount} videos</span>
                </Link>
              </li>
            ))}
            {q.trim().length > 1 && (
              <li role="option" aria-selected={false}>
                <Link href={`/search?q=${encodeURIComponent(q.trim())}`} className="flex min-h-12 items-center gap-2 px-4 py-3 text-sm text-accent hover:bg-bg">
                  <Sparkles size={16} /> Search resident videos for “{q.trim()}”
                </Link>
              </li>
            )}
          </ul>
        )}
      </form>

      <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5" role="group" aria-label="What matters to you">
        {DEALBREAKERS.map((d) => (
          <button key={d.id} aria-pressed={focus === d.id} onClick={() => setFocus(focus === d.id ? null : d.id)}
            className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm ${focus === d.id ? "border-accent bg-accent text-white" : "border-line bg-surface"}`}>
            <Icon name={d.icon} size={14} /> {d.label}
          </button>
        ))}
      </div>

      <section className="mt-9" aria-labelledby="talked-title">
        <h2 id="talked-title" className="font-display text-xl font-semibold">Most talked-about areas</h2>
        <div className="no-scrollbar -mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
          {mostTalked.map((card, index) => (
            <Link key={card.slug} href={`/b/${card.slug}`} className="group relative aspect-[4/5] w-[64vw] max-w-[280px] shrink-0 snap-start overflow-hidden rounded-[20px] bg-none-bg shadow-sm">
              {card.coverThumbnail && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={card.coverThumbnail} alt="" loading={index === 0 ? "eager" : "lazy"} referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
              )}
              <span className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80" />
              <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-ink">#{index + 1}</span>
              <span className="absolute inset-x-4 bottom-4 text-white">
                <span className="block font-display text-xl font-semibold leading-tight">{card.name}</span>
                <span className="mt-1 inline-flex items-center gap-1.5 text-sm text-white/90">
                  <VideoIcon size={15} aria-hidden="true" /> {card.videoCount} resident {card.videoCount === 1 ? "video" : "videos"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="happy-title">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="happy-title" className="font-display text-xl font-semibold">Residents happy about</h2>
            <p className="mt-1 text-sm text-muted">Good signals from resident videos</p>
          </div>
        </div>
        {sorted.length ? (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {sorted.map((card) => <CompactAreaCard key={card.slug} c={card} focusTags={focusTags} />)}
          </div>
        ) : (
          <p className="mt-3 rounded-2xl border border-line bg-surface p-4 text-sm text-muted">More resident videos will help surface what people value.</p>
        )}
      </section>

      {lowDataAreas.length > 0 && (
        <section className="mt-9" aria-labelledby="few-videos-title">
          <h2 id="few-videos-title" className="font-display text-xl font-semibold">Few videos yet</h2>
          <p className="mt-1 text-sm text-muted">A small sample is an early signal, not a verdict.</p>
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-surface">
            {lowDataAreas.map((card) => (
              <li key={card.slug}>
                <Link href={`/b/${card.slug}`} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition hover:bg-bg">
                  <span>
                    <span className="block font-medium">{card.name}</span>
                    <span className="text-xs text-muted">{card.videoCount === 0 ? "No resident videos yet" : `${card.videoCount} resident ${card.videoCount === 1 ? "video" : "videos"}`}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${card.videoCount === 0 ? "bg-none-bg text-ink" : "bg-mixed-bg text-mixed"}`}>
                    {card.videoCount === 0 ? "No data" : "Few videos"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
