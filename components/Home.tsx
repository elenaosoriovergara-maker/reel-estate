"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, KeyRound, Eye, Layers, Search, ShieldCheck, Sparkles, Video as VideoIcon, X } from "lucide-react";
import type { TagState } from "@/lib/types";
import { TAGS, TAG_BY_ID } from "@/lib/tags";
import { DEALBREAKERS } from "@/lib/dealbreakers";
import type { Platform } from "@/lib/types";
import { Icon } from "./Icon";
import { Thumb } from "./Thumb";
import { Skyline, hashSeed } from "./Skyline";
import { CountUp, Reveal } from "./Reveal";
import { AreaImage, PhotoCredit } from "./Photo";
import { PHOTOS, photoFor } from "@/lib/photos";

export interface CardData {
  slug: string;
  name: string;
  area: string;
  kind: "area" | "building";
  videoCount: number;
  coverThumbnail: string | null;
  coverPlatform: Platform | null;
  lowData: boolean;
  tags: { tagId: string; state: TagState; videoCount: number }[];
}

const EMPTY_FOCUS = new Set<string>();

function Cover({ c, eager }: { c: CardData; eager?: boolean }) {
  const photo = photoFor(c.slug);
  if (photo) return <span className="zoom-img absolute inset-0"><AreaImage photo={photo} seed={c.slug} eager={eager} /></span>;
  return c.coverThumbnail && c.coverPlatform ? (
    <Thumb src={c.coverThumbnail} platform={c.coverPlatform} seed={c.slug} loading={eager ? "eager" : "lazy"} className="zoom-img absolute inset-0" />
  ) : (
    <span className="zoom-img absolute inset-0"><Skyline seed={hashSeed(c.slug)} className="h-full w-full" /></span>
  );
}

function signals(c: CardData) {
  return {
    good: c.tags.filter((t) => t.state === "good"),
    concerns: c.tags.filter((t) => t.state === "watch" || t.state === "mixed").length,
    hints: c.tags.filter((t) => t.state === "once").length,
  };
}

/** Area card: picture on top, facts below (Westio amenity cards / Booking result cards). */
export function CompactAreaCard({ c, focusTags = EMPTY_FOCUS, eagerThumbnail = false }: { c: CardData; focusTags?: Set<string>; eagerThumbnail?: boolean }) {
  const { good, concerns, hints } = signals(c);
  const goodTags = [...good].sort((a, b) => Number(focusTags.has(b.tagId)) - Number(focusTags.has(a.tagId)) || b.videoCount - a.videoCount).slice(0, 2);
  const focusCovered = focusTags.size ? c.tags.filter((t) => focusTags.has(t.tagId) && t.state !== "none").length : 0;
  return (
    <Link href={`/b/${c.slug}`} className="group block overflow-hidden rounded-[22px] bg-surface shadow-[0_1px_0_rgba(0,0,0,.04)] ring-1 ring-line transition duration-500 hover:-translate-y-1 hover:shadow-xl">
      <span className="relative block aspect-[16/10] overflow-hidden bg-none-bg">
        <Cover c={c} eager={eagerThumbnail} />
        <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-ink backdrop-blur">
          <VideoIcon size={12} aria-hidden="true" /> {c.videoCount}
        </span>
        <span className="absolute bottom-3 left-4 right-14 display text-2xl text-white sm:text-[26px]">{c.name}</span>
        <span className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-white text-ink transition duration-500 group-hover:rotate-45">
          <ArrowUpRight size={16} aria-hidden="true" />
        </span>
      </span>
      <span className="flex min-h-[64px] flex-wrap items-center gap-1.5 px-4 py-3" aria-label="Resident signals">
        {focusTags.size > 0 && <span className="mr-1 text-xs font-medium text-sand-deep">{focusCovered}/{focusTags.size} of your topics</span>}
        {goodTags.map((t) => (
          <span key={t.tagId} className="inline-flex items-center gap-1 rounded-full bg-good-bg px-2.5 py-1 text-xs font-medium text-good">
            <Icon name={TAG_BY_ID[t.tagId].icon} size={12} /> {TAG_BY_ID[t.tagId].label}
          </span>
        ))}
        {concerns > 0 && <span className="rounded-full bg-watch-bg px-2.5 py-1 text-xs font-medium text-watch">{concerns} to watch</span>}
        {hints > 0 && <span className="rounded-full border border-dashed border-line px-2.5 py-1 text-xs text-muted">{hints} early {hints === 1 ? "hint" : "hints"}</span>}
        {!goodTags.length && !concerns && !hints && <span className="text-xs text-muted">No findings yet</span>}
      </span>
    </Link>
  );
}

function Nav() {
  return (
    <nav className="fade-up relative z-20 mx-auto flex max-w-6xl items-center justify-between px-5 pt-5" aria-label="Main">
      <Link href="/" className="inline-flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-white">
        <KeyRound size={20} strokeWidth={2.2} className="text-sand" /> TrueKey
      </Link>
      <div className="glass hidden items-center gap-1 rounded-full px-2 py-1.5 text-sm text-white/90 sm:flex">
        {[["#areas", "Areas"], ["#how", "How it works"], ["#few", "Early signals"]].map(([href, label]) => (
          <a key={href} href={href} className="rounded-full px-3 py-1.5 transition hover:bg-white/15">{label}</a>
        ))}
      </div>
      <a href="#search-box" className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-sand">Find a building</a>
    </nav>
  );
}

export function Home({ cards }: { cards: CardData[] }) {
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const rail = useRef<HTMLDivElement>(null);
  const focusTags = useMemo(() => new Set<string>(focus ? DEALBREAKERS.find((d) => d.id === focus)?.tags ?? [] : []), [focus]);
  const focusDef = focus ? DEALBREAKERS.find((d) => d.id === focus) ?? null : null;
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return cards.filter((c) => `${c.name} ${c.area}`.toLowerCase().includes(s)).slice(0, 6);
  }, [q, cards]);
  const areas = useMemo(() => cards.filter((c) => c.kind === "area"), [cards]);
  const mostTalked = [...areas].filter((c) => c.videoCount > 0).sort((a, b) => b.videoCount - a.videoCount).slice(0, 5);
  const sorted = useMemo(() => {
    const happy = areas.filter((c) => c.tags.some((t) => t.state !== "none") && !c.lowData);
    if (!focus) return happy;
    const score = (c: CardData) => c.tags.filter((t) => focusTags.has(t.tagId) && t.state !== "none").length;
    return [...happy].sort((a, b) => score(b) - score(a) || b.videoCount - a.videoCount);
  }, [areas, focus, focusTags]);
  const shown = new Set(sorted.map((c) => c.slug));
  const lowDataAreas = areas.filter((c) => !shown.has(c.slug)).sort((a, b) => a.videoCount - b.videoCount);
  const totalVideos = cards.reduce((n, c) => n + c.videoCount, 0);

  const go = () => {
    if (active >= 0 && matches[active]) return router.push(`/b/${matches[active].slug}`);
    const exact = cards.find((c) => [c.name, c.area].some((n) => n.toLowerCase() === q.trim().toLowerCase()));
    if (exact) return router.push(`/b/${exact.slug}`);
    if (q.trim().length > 1) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };
  const scrollRail = (dir: number) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: "smooth" });

  const stats = [
    { n: areas.length, label: "Dubai areas", Icon: Layers },
    { n: totalVideos, label: "Resident videos", Icon: VideoIcon },
    { n: TAGS.length, label: "Topics checked", Icon: Eye },
    { n: 3, label: "Video platforms", Icon: ShieldCheck },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative isolate min-h-[100svh] overflow-hidden bg-accent-deep text-white sm:min-h-[760px]">
        <div className="ken absolute inset-0 -z-10"><AreaImage photo={PHOTOS.hero} seed="hero" eager /></div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/60 via-black/25 to-black/80" />
        <PhotoCredit photo={PHOTOS.hero} className="absolute bottom-3 right-4 z-10 text-white/60" />
        <Nav />
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-12 pt-16 sm:pt-24 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow fade-up text-white/80" style={{ animationDelay: "150ms" }}>Dubai rentals, seen by residents</p>
            <h1 className="display mt-5 text-[3.4rem] sm:text-[5.5rem] lg:text-[6.5rem]">
              <span className="rise-mask"><span className="rise" style={{ animationDelay: "200ms" }}>See the</span></span>
              <span className="rise-mask"><span className="rise" style={{ animationDelay: "320ms" }}>building</span></span>
              <span className="rise-mask"><span className="rise text-sand" style={{ animationDelay: "440ms" }}>before you sign</span></span>
            </h1>
            <p className="fade-up mt-6 max-w-md text-base leading-7 text-white/80 sm:text-lg" style={{ animationDelay: "650ms" }}>
              Leaks, noise, parking, lifts. What people who live there show in public videos, next to what the listing promises.
            </p>

            <form id="search-box" className="fade-up relative mt-8 max-w-xl scroll-mt-24" style={{ animationDelay: "800ms" }} role="search" onSubmit={(e) => { e.preventDefault(); go(); }}>
              <label htmlFor="q" className="sr-only">Search a building or area</label>
              <div className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 text-ink shadow-2xl">
                <Search size={20} className="shrink-0 text-muted" aria-hidden="true" />
                <input
                  id="q"
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setActive(-1); }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, matches.length - 1)); }
                    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
                    if (e.key === "Escape") setQ("");
                  }}
                  role="combobox"
                  aria-expanded={q.trim().length > 0}
                  aria-controls="suggestions"
                  aria-autocomplete="list"
                  aria-activedescendant={active >= 0 ? `s-${active}` : undefined}
                  autoComplete="off"
                  placeholder="JVC, Princess Tower, Marina…"
                  className="min-h-12 w-full min-w-0 bg-transparent text-base outline-none"
                />
                {q && (
                  <button type="button" onClick={() => { setQ(""); setActive(-1); }} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted hover:text-ink" aria-label="Clear search"><X size={18} /></button>
                )}
                <button type="submit" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-sand hover:text-ink">
                  Search <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
              {q.trim().length > 0 && (
                <ul id="suggestions" role="listbox" className="fade-in absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-3xl bg-surface text-ink shadow-2xl ring-1 ring-black/5">
                  {matches.map((c, i) => (
                    <li key={c.slug} id={`s-${i}`} role="option" aria-selected={i === active}>
                      <Link href={`/b/${c.slug}`} className={`flex min-h-14 items-center gap-3 px-4 py-2.5 text-sm hover:bg-bg ${i === active ? "bg-bg" : ""}`}>
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl"><AreaImage photo={photoFor(c.slug)} seed={c.slug} /></span>
                        <span className="min-w-0 flex-1"><span className="block font-medium">{c.name}</span><span className="text-xs text-muted">{c.kind === "area" ? "Area" : c.area}</span></span>
                        <span className="text-xs text-muted">{c.videoCount} videos</span>
                      </Link>
                    </li>
                  ))}
                  {q.trim().length > 1 && (
                    <li role="option" aria-selected={false}>
                      <Link href={`/search?q=${encodeURIComponent(q.trim())}`} className="flex min-h-14 items-center gap-3 border-t border-line px-4 py-2.5 text-sm font-medium hover:bg-bg">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sand/30 text-sand-deep"><Sparkles size={16} aria-hidden="true" /></span>
                        Search resident videos for “{q.trim()}”
                      </Link>
                    </li>
                  )}
                </ul>
              )}
            </form>
          </div>

          <dl className="glass fade-up grid grid-cols-2 overflow-hidden rounded-[24px] lg:grid-cols-1" style={{ animationDelay: "950ms" }}>
            {stats.map(({ n, label, Icon: I }, i) => (
              <div key={label} className={`flex flex-col items-start gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 ${i % 2 ? "border-l border-white/15 lg:border-l-0" : ""} ${i > 1 ? "border-t border-white/15" : ""} ${i === 1 ? "lg:border-t lg:border-white/15" : ""}`}>
                <dd className="display text-4xl sm:text-5xl"><CountUp to={n} /></dd>
                <dt className="flex items-center gap-2 text-[11px] uppercase leading-tight tracking-wide text-white/75 sm:text-right">
                  <span className="max-w-[7rem]">{label}</span> <I size={16} aria-hidden="true" className="hidden sm:block" />
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Marquee of topics */}
      <div className="overflow-hidden border-b border-line bg-bg py-5" aria-hidden="true">
        <div className="marquee">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {TAGS.map((t) => (
                <span key={t.id} className="display flex items-center gap-6 px-6 text-3xl text-ink/80 sm:text-4xl">
                  {t.label} <span className="text-lg text-sand">✱</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-5 pb-16">
        {/* Most talked-about */}
        <section className="pt-16" aria-labelledby="talked-title">
          <Reveal className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-sand-deep">Most talked-about</p>
              <h2 id="talked-title" className="display mt-3 text-4xl sm:text-6xl">Where residents<br />film the most</h2>
            </div>
            <div className="hidden gap-2 sm:flex">
              <button onClick={() => scrollRail(-1)} className="grid h-12 w-12 place-items-center rounded-full border border-line bg-surface transition hover:bg-ink hover:text-white" aria-label="Previous areas"><ArrowLeft size={18} /></button>
              <button onClick={() => scrollRail(1)} className="grid h-12 w-12 place-items-center rounded-full border border-line bg-surface transition hover:bg-ink hover:text-white" aria-label="Next areas"><ArrowRight size={18} /></button>
            </div>
          </Reveal>
          <div ref={rail} className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-2">
            {mostTalked.map((c, i) => {
              const { good } = signals(c);
              return (
                <Reveal key={c.slug} delay={i * 90} className="w-[80vw] max-w-[400px] shrink-0 snap-start">
                  <Link href={`/b/${c.slug}`} className="group relative block aspect-[3/4] overflow-hidden rounded-[26px] bg-ink">
                    <Cover c={c} eager={i === 0} />
                    <span className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/75" />
                    <span className="eyebrow absolute left-5 top-5 text-white/90">Ranked {i + 1} of {mostTalked.length}</span>
                    <span className="absolute inset-x-5 bottom-5 text-white">
                      <span className="display block text-5xl">{c.name}</span>
                      <span className="mt-3 flex flex-wrap gap-1.5">
                        <span className="glass rounded-full px-3 py-1 text-xs">{c.videoCount} resident videos</span>
                        {good.slice(0, 1).map((t) => <span key={t.tagId} className="glass rounded-full px-3 py-1 text-xs">Loved: {TAG_BY_ID[t.tagId].label}</span>)}
                      </span>
                      <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink transition group-hover:bg-sand">
                        Explore area <ArrowUpRight size={15} className="transition duration-500 group-hover:rotate-45" aria-hidden="true" />
                      </span>
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* Areas with filter */}
        <section id="areas" className="scroll-mt-6 pt-20" aria-labelledby="happy-title">
          <Reveal>
            <p className="eyebrow text-sand-deep">Every area</p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <h2 id="happy-title" className="display text-4xl sm:text-6xl">What matters<br />to you?</h2>
              <p className="max-w-sm text-sm leading-6 text-muted" aria-live="polite">
                {focusDef
                  ? <>Areas sorted by what residents show about <span className="font-semibold text-ink">{focusDef.label.toLowerCase()}</span>.</>
                  : "Pick what you can't compromise on. We'll sort areas by how much residents have shown about it."}
              </p>
            </div>
          </Reveal>
          <Reveal delay={100} className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="What matters to you">
            {DEALBREAKERS.map((d) => (
              <button key={d.id} aria-pressed={focus === d.id} onClick={() => setFocus(focus === d.id ? null : d.id)} className={`chip ${focus === d.id ? "chip-on" : ""}`}>
                <Icon name={d.icon} size={15} /> {d.label}
              </button>
            ))}
            {focus && <button onClick={() => setFocus(null)} className="chip border-transparent bg-transparent text-muted">Clear</button>}
          </Reveal>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((c, i) => (
              <Reveal key={c.slug} delay={(i % 3) * 80}><CompactAreaCard c={c} focusTags={focusTags} /></Reveal>
            ))}
          </div>
        </section>
      </main>

      {/* How it works (dark band) */}
      <section id="how" className="scroll-mt-6 bg-accent-deep text-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Reveal>
            <p className="eyebrow text-sand">How it works</p>
            <h2 className="display mt-3 max-w-3xl text-4xl sm:text-6xl">Real residents, not agents</h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              { I: Search, t: "We find the videos", d: "Public TikTok, Instagram and YouTube clips filmed in each area and building." },
              { I: ShieldCheck, t: "We drop the ads", d: "Agents, developers and paid promos are filtered out before anything is counted." },
              { I: Eye, t: "We tag what they show", d: "Leaks, lifts, noise, parking and 24 more topics, each linked back to the clip." },
            ].map(({ I, t, d }, i) => (
              <Reveal key={t} delay={i * 120} className="rounded-[24px] border border-white/12 bg-white/[.04] p-6">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-sand text-ink"><I size={20} aria-hidden="true" /></span>
                <h3 className="mt-6 font-display text-2xl tracking-tight">{t}</h3>
                <p className="mt-2 text-sm leading-6 text-white/70">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {lowDataAreas.length > 0 && (
        <section id="few" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20" aria-labelledby="few-videos-title">
          <Reveal>
            <p className="eyebrow text-sand-deep">Early signals</p>
            <h2 id="few-videos-title" className="display mt-3 text-4xl sm:text-6xl">Few videos yet</h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted">A small sample is an early signal, not a verdict. Grey means no data, not no problem.</p>
          </Reveal>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {lowDataAreas.map((c, i) => (
              <Reveal as="li" key={c.slug} delay={i * 80}>
                <Link href={`/b/${c.slug}`} className="group flex min-h-20 items-center gap-4 py-4">
                  <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-2xl"><AreaImage photo={photoFor(c.slug)} seed={c.slug} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="display block text-2xl sm:text-3xl">{c.name}</span>
                    <span className="text-xs text-muted">{c.videoCount === 0 ? "No resident videos yet" : `${c.videoCount} resident ${c.videoCount === 1 ? "video" : "videos"}`}</span>
                  </span>
                  <span className={`hidden rounded-full px-3 py-1 text-xs font-medium sm:inline ${c.videoCount === 0 ? "bg-none-bg text-none" : "bg-mixed-bg text-mixed"}`}>
                    {c.videoCount === 0 ? "No data" : "Few videos"}
                  </span>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line transition duration-500 group-hover:rotate-45 group-hover:bg-ink group-hover:text-white">
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>
      )}

      <details className="mx-auto max-w-6xl px-5 pb-4 text-xs text-muted">
        <summary className="cursor-pointer py-2">Photo credits (Wikimedia Commons)</summary>
        <ul className="mt-1 grid gap-1 sm:grid-cols-2">
          {Object.entries(PHOTOS).map(([key, photo]) => (
            <li key={key}><span className="capitalize">{key.replace(/-/g, " ")}</span>: <PhotoCredit photo={photo} className="text-xs" /></li>
          ))}
        </ul>
      </details>
    </>
  );
}
