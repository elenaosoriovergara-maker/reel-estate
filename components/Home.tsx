"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Video as VideoIcon, Sparkles } from "lucide-react";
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

const STATE_DOT: Record<TagState, string> = { good: "text-good", watch: "text-watch", mixed: "text-mixed", once: "text-muted", none: "text-none" };

function Card({ c, focusTags }: { c: CardData; focusTags: Set<string> }) {
  const shown = [...c.tags]
    .filter((t) => t.state !== "none")
    .sort((a, b) => Number(focusTags.has(b.tagId)) - Number(focusTags.has(a.tagId)) || b.videoCount - a.videoCount)
    .slice(0, 5);
  return (
    <Link href={`/b/${c.slug}`} className="group block overflow-hidden rounded-[var(--radius)] border border-line bg-surface transition hover:shadow-lg">
      <div className="relative aspect-[4/3] bg-none-bg">
        {c.coverThumbnail && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.coverThumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition group-hover:scale-[1.02]" />
        )}
        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-xs font-medium text-white">
          <VideoIcon size={12} /> {c.videoCount} {c.videoCount === 1 ? "video" : "videos"}
        </span>
        {c.lowData && <span className="absolute right-2 top-2 rounded-full bg-mixed-bg px-2 py-0.5 text-[11px] font-medium text-mixed">Few videos</span>}
      </div>
      <div className="p-3">
        <h3 className="font-display text-base font-semibold leading-tight">{c.name}</h3>
        <p className="text-xs text-muted">{c.kind === "area" ? "Area" : c.area}</p>
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Top tags">
          {shown.map((t) => (
            <li key={t.tagId} title={TAG_BY_ID[t.tagId].label} className={`grid h-7 w-7 place-items-center rounded-lg bg-bg ${STATE_DOT[t.state]} ${focusTags.has(t.tagId) ? "ring-2 ring-accent" : ""}`}>
              <Icon name={TAG_BY_ID[t.tagId].icon} size={15} />
              <span className="sr-only">{TAG_BY_ID[t.tagId].label}: {t.state}</span>
            </li>
          ))}
        </ul>
      </div>
    </Link>
  );
}

export function Home({ cards }: { cards: CardData[] }) {
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const focusTags = new Set<string>(focus ? DEALBREAKERS.find((d) => d.id === focus)?.tags ?? [] : []);
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return cards.filter((c) => `${c.name} ${c.area}`.toLowerCase().includes(s)).slice(0, 6);
  }, [q, cards]);
  const sorted = useMemo(() => {
    if (!focus) return cards;
    const score = (c: CardData) => c.tags.filter((t) => focusTags.has(t.tagId) && t.state !== "none").length;
    return [...cards].sort((a, b) => score(b) - score(a));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, focus]);

  const go = () => {
    if (active >= 0 && matches[active]) return router.push(`/b/${matches[active].slug}`);
    const exact = cards.find((c) => [c.name, c.area].some((n) => n.toLowerCase() === q.trim().toLowerCase()));
    if (exact) return router.push(`/b/${exact.slug}`);
    if (q.trim().length > 1) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <main className="mx-auto max-w-5xl px-5 pt-8">
      <p className="font-display text-sm font-bold tracking-tight text-accent">Reel Estate</p>
      <h1 className="mt-2 font-display text-[2rem] font-bold leading-[1.1] sm:text-5xl">See the building<br />before you sign.</h1>
      <p className="mt-3 max-w-md text-sm text-muted">Listing photos don&apos;t show leaks, noise or the parking fight. Resident videos do. Search a Dubai building or area.</p>

      <form className="relative mt-6" role="search" onSubmit={(e) => { e.preventDefault(); go(); }}>
        <label htmlFor="q" className="sr-only">Search a building or area</label>
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={20} />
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
          className="w-full rounded-full border border-line bg-surface py-4 pl-12 pr-28 text-base shadow-sm outline-none focus:border-accent"
        />
        <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white">Search</button>
        {q.trim().length > 0 && (
          <ul id="suggestions" role="listbox" className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
            {matches.map((c, i) => (
              <li key={c.slug} id={`s-${i}`} role="option" aria-selected={i === active}>
                <Link href={`/b/${c.slug}`} className={`flex items-center justify-between px-4 py-3 text-sm hover:bg-bg ${i === active ? "bg-bg" : ""}`}>
                  <span><span className="font-medium">{c.name}</span> <span className="text-muted">· {c.kind === "area" ? "Area" : c.area}</span></span>
                  <span className="text-xs text-muted">{c.videoCount} videos</span>
                </Link>
              </li>
            ))}
            {q.trim().length > 1 && (
              <li role="option" aria-selected={false}>
                <Link href={`/search?q=${encodeURIComponent(q.trim())}`} className="flex items-center gap-2 px-4 py-3 text-sm text-accent hover:bg-bg">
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
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${focus === d.id ? "border-accent bg-accent text-white" : "border-line bg-surface"}`}>
            <Icon name={d.icon} size={14} /> {d.label}
          </button>
        ))}
      </div>

      <h2 className="mt-8 font-display text-lg font-semibold">Popular in Dubai</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {sorted.map((c) => <Card key={c.slug} c={c} focusTags={focusTags} />)}
      </div>
    </main>
  );
}
