"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, ArrowLeft, Check, CheckSquare, ChevronDown, ChevronRight, Eye, Info, MessageSquare,
  Share2, Sparkles, ThumbsUp, Video as VideoIcon, X,
} from "lucide-react";
import type { Building, TagState, TagSummary, Video } from "@/lib/types";
import { CATEGORIES, TAG_BY_ID } from "@/lib/tags";
import { DEALBREAKERS } from "@/lib/dealbreakers";
import { fmtDate, fmtViews, PLATFORM_LABEL } from "@/lib/format";
import { summarize } from "@/lib/summary";
import { Icon } from "./Icon";
import { StatePill, STATE_META } from "./StatePill";
import { VideoRailCard, VideoThumb } from "./VideoCard";
import { CountUp, Reveal } from "./Reveal";
import { AreaImage, PhotoCredit } from "./Photo";
import { photoFor } from "@/lib/photos";

/** Problems first, then praise, then single mentions: what a renter needs to see before signing. */
const STATE_ORDER: Record<TagState, number> = { watch: 0, mixed: 1, good: 2, once: 3, none: 4 };

const FOCUSABLE_SELECTOR = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

function useSheetFocus(
  panelRef: { current: HTMLDivElement | null },
  closeRef: { current: HTMLButtonElement | null },
  onClose: () => void,
) {
  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
        .filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const active = document.activeElement;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [closeRef, onClose, panelRef]);
}

function Sheet({ labelledBy, onClose, closeLabel, header, children }: {
  labelledBy: string; onClose: () => void; closeLabel: string; header: React.ReactNode; children: React.ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useSheetFocus(panelRef, closeRef, onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <button className="fade-in absolute inset-0 bg-black/45" aria-label="Close" onClick={onClose} tabIndex={-1} />
      <div ref={panelRef} tabIndex={-1} className="sheet-in relative flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl">
        <div className="border-b border-line px-5 pb-3 pt-2">
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 pt-1">{header}</div>
            <button ref={closeRef} onClick={onClose} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-bg" aria-label={closeLabel}><X size={20} /></button>
          </div>
        </div>
        <div className="overflow-y-auto px-5 pb-6 pt-4">{children}</div>
      </div>
    </div>
  );
}

function EvidenceSheet({ t, videos, onClose }: { t: TagSummary; videos: Map<string, Video>; onClose: () => void }) {
  const def = TAG_BY_ID[t.tagId];
  return (
    <Sheet
      labelledBy="sheet-title"
      onClose={onClose}
      closeLabel="Close evidence"
      header={
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-bg"><Icon name={def.icon} size={22} /></span>
          <div>
            <h2 id="sheet-title" className="font-display text-lg font-semibold leading-tight">{def.label}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <StatePill state={t.state} />
              {t.goodCount + t.problemCount > 0 && <span>{t.goodCount} positive · {t.problemCount} problem</span>}
            </div>
          </div>
        </div>
      }
    >
      <p className="text-sm leading-6">{t.summaryLine}.</p>
      {t.state === "once" && (
        <p className="mt-2 flex items-start gap-2 rounded-xl bg-bg p-3 text-xs text-muted">
          <Info size={14} className="mt-0.5 shrink-0" /> Only one video so far. Treat it as a hint, not a pattern.
        </p>
      )}
      <h3 className="mt-5 text-xs font-semibold uppercase tracking-wide text-muted">From resident videos</h3>
      <ul className="mt-2 space-y-3">
        {t.evidence.map((e) => {
          const v = videos.get(e.videoId);
          if (!v) return null;
          const good = e.sentiment === "good";
          return (
            <li key={e.videoId}>
              <a
                href={v.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex gap-3 rounded-2xl border border-line p-3 transition hover:border-ink/20 hover:shadow-sm"
                aria-label={`Watch on ${PLATFORM_LABEL[v.platform]}: video by @${v.creatorHandle}`}
              >
                <VideoThumb v={v} className="aspect-[3/4] w-20 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold ${good ? "text-good" : "text-watch"}`}>
                    {good ? <ThumbsUp size={12} /> : <AlertTriangle size={12} />} {good ? "Positive" : "Problem"}
                  </span>
                  <p className="mt-1 text-[15px] font-semibold leading-snug">“{e.quote}”</p>
                  <span className="mt-auto pt-2 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      {e.evidenceType === "seen" ? <Eye size={12} /> : <MessageSquare size={12} />}
                      {e.evidenceType === "seen" ? "Seen in video" : `Said by ${v.speakerType === "advert" ? "advertiser" : v.speakerType}`}
                    </span>
                    <span className="mt-0.5 block truncate">
                      <span className="font-medium text-ink">@{v.creatorHandle}</span> · {PLATFORM_LABEL[v.platform]} · {fmtViews(v.views)} views · {fmtDate(v.publishedAt)}
                    </span>
                  </span>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-[11px] text-muted">Videos open on the original platform. We never download or re-host them.</p>
    </Sheet>
  );
}

function checklistItems(b: Building) {
  const asks = b.tags
    .filter((t) => t.state === "watch" || t.state === "mixed" || (t.state === "once" && t.problemCount > 0))
    .map((t) => ({ key: t.tagId, icon: TAG_BY_ID[t.tagId].icon, text: `Ask about ${TAG_BY_ID[t.tagId].label.toLowerCase()}: ${t.summaryLine.toLowerCase()}.`, kind: "ask" as const }));
  const unverified = b.tags
    .filter((t) => t.state === "none" && b.listingSays.includes(t.tagId))
    .map((t) => ({ key: t.tagId, icon: TAG_BY_ID[t.tagId].icon, text: `Listing says ${TAG_BY_ID[t.tagId].label.toLowerCase()}. No resident video yet, so see it yourself.`, kind: "verify" as const }));
  const always = ["Run every tap and the shower for a minute.", "Visit at rush hour and after 10pm.", "Look under sinks and around AC vents for stains."]
    .map((text) => ({ key: text, icon: null, text, kind: "always" as const }));
  return [...asks, ...unverified, ...always];
}

function Checklist({ b, onClose }: { b: Building; onClose: () => void }) {
  const items = useMemo(() => checklistItems(b), [b]);
  const [done, setDone] = useState<Set<string>>(new Set());
  const groups = [
    { kind: "ask", title: "Residents flagged" },
    { kind: "verify", title: "Listing claims nobody has shown" },
    { kind: "always", title: "Every viewing" },
  ] as const;
  return (
    <Sheet
      labelledBy="checklist-title"
      onClose={onClose}
      closeLabel="Close checklist"
      header={
        <>
          <h2 id="checklist-title" className="font-display text-lg font-semibold leading-tight">Viewing checklist</h2>
          <p className="mt-0.5 text-sm text-muted">{done.size} of {items.length} checked at {b.name}</p>
        </>
      }
    >
      <div className="h-1.5 overflow-hidden rounded-full bg-none-bg" aria-hidden="true">
        <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(done.size / items.length) * 100}%` }} />
      </div>
      {groups.map(({ kind, title }) => {
        const list = items.filter((item) => item.kind === kind);
        if (!list.length) return null;
        return (
          <section key={kind} className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
            <ul className="mt-2 space-y-2">
              {list.map((item) => {
                const checked = done.has(item.key);
                return (
                  <li key={item.key}>
                    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${checked ? "border-accent/30 bg-accent/5 text-muted" : "border-line"} ${kind === "verify" ? "border-dashed" : ""}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setDone((current) => {
                          const next = new Set(current);
                          if (next.has(item.key)) next.delete(item.key); else next.add(item.key);
                          return next;
                        })}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
                      />
                      <span className={checked ? "line-through decoration-muted/60" : ""}>
                        {item.icon && <Icon name={item.icon} size={14} className="mr-1.5 inline align-[-2px]" />}
                        {item.text}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </Sheet>
  );
}

/** Booking-style photo mosaic: one large tile, two small, and a "+N" overlay on the last. */
function VideoMosaic({ videos }: { videos: Video[] }) {
  const shown = videos.slice(0, 3);
  const extra = videos.length - shown.length;
  if (!shown.length) return null;
  const layout = shown.length === 1 ? "grid-cols-1" : shown.length === 2 ? "grid-cols-2" : "grid-cols-3 grid-rows-2";
  return (
    <section aria-label="Resident videos" className={`mt-6 grid h-[280px] gap-2 sm:h-[400px] ${layout}`}>
      {shown.map((video, index) => (
        <a
          key={video.id}
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`group relative block min-h-0 ${shown.length >= 3 && index === 0 ? "col-span-2 row-span-2" : ""}`}
          aria-label={`Open ${PLATFORM_LABEL[video.platform]} video by @${video.creatorHandle}, ${fmtViews(video.views)} views`}
        >
          <VideoThumb v={video} className="h-full rounded-[22px]" showViews />
          {index === shown.length - 1 && extra > 0 && (
            <span className="display absolute inset-0 grid place-items-center rounded-[22px] bg-black/50 text-4xl text-white backdrop-blur-[2px]">+{extra}</span>
          )}
        </a>
      ))}
    </section>
  );
}

function FindingRow({ t, onOpen, dim }: { t: TagSummary; onOpen: (opener: HTMLButtonElement) => void; dim?: boolean }) {
  const def = TAG_BY_ID[t.tagId];
  const m = STATE_META[t.state];
  const none = t.state === "none";
  return (
    <button
      type="button"
      onClick={(event) => onOpen(event.currentTarget)}
      disabled={none}
      aria-label={`${def.label}: ${none ? "no resident videos yet" : `${m.label}. ${t.summaryLine}`}`}
      className={`group flex w-full items-center gap-4 rounded-[20px] border bg-surface p-4 text-left transition duration-300 ${
        none ? "cursor-default border-dashed border-line bg-transparent" : "border-line hover:-translate-y-0.5 hover:border-ink/20 hover:shadow-lg active:scale-[.99]"
      } ${dim ? "opacity-60" : ""}`}
    >
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${none ? "bg-none-bg text-none" : m.cls.replace(/border\S*/g, "")}`}>
        <Icon name={def.icon} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg leading-tight tracking-tight">{def.label}</span>
        {none ? (
          <span className="mt-0.5 block text-sm text-muted">No resident videos mention this yet</span>
        ) : (
          <>
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <StatePill state={t.state} />
              <span className="inline-flex items-center gap-1"><VideoIcon size={12} aria-hidden="true" />{t.videoCount} {t.videoCount === 1 ? "video" : "videos"}</span>
            </span>
            <span className="mt-1 block text-sm leading-snug text-muted">{t.summaryLine}.</span>
          </>
        )}
      </span>
      {!none && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line transition duration-300 group-hover:bg-ink group-hover:text-white"><ChevronRight size={16} aria-hidden="true" /></span>}
    </button>
  );
}

function ShareButton({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="grid h-11 w-11 place-items-center rounded-full hover:bg-bg"
      aria-label={copied ? "Link copied" : `Share ${name}`}
      onClick={async () => {
        const url = window.location.href;
        try {
          if (navigator.share) {
            await navigator.share({ title: `${name} · TrueKey`, url });
            return;
          }
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {}
      }}
    >
      {copied ? <Check size={19} className="text-good" /> : <Share2 size={19} />}
      <span className="sr-only" aria-live="polite">{copied ? "Link copied" : ""}</span>
    </button>
  );
}

export function BuildingView({ b, backHref = "/" }: { b: Building; backHref?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [checklist, setChecklist] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [titleHidden, setTitleHidden] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef(false);

  const videos = useMemo(() => new Map(b.videos.map((v) => [v.id, v])), [b.videos]);
  const byId = useMemo(() => new Map(b.tags.map((t) => [t.tagId, t])), [b.tags]);
  const known = useMemo(
    () => b.tags.filter((t) => t.state !== "none").sort((a, c) => STATE_ORDER[a.state] - STATE_ORDER[c.state] || c.videoCount - a.videoCount),
    [b.tags],
  );
  const unknown = b.tags.filter((t) => t.state === "none");
  const counts = {
    good: b.tags.filter((t) => t.state === "good").length,
    concern: b.tags.filter((t) => t.state === "watch" || t.state === "mixed").length,
    once: b.tags.filter((t) => t.state === "once").length,
  };
  const focusDef = focus ? DEALBREAKERS.find((d) => d.id === focus) : null;
  const visible: TagSummary[] = focusDef
    ? focusDef.tags.map((id) => byId.get(id)).filter((t): t is TagSummary => !!t).sort((a, c) => STATE_ORDER[a.state] - STATE_ORDER[c.state])
    : known;
  const summary = summarize(b);
  const openTag = open ? byId.get(open) : null;
  const checkCount = useMemo(() => checklistItems(b).length, [b]);

  const openTagFrom = (tagId: string, opener: HTMLElement) => {
    openerRef.current = opener;
    restoreFocusRef.current = false;
    setOpen(tagId);
  };
  const closeModal = useCallback(() => {
    restoreFocusRef.current = true;
    setOpen(null);
    setChecklist(false);
  }, []);

  useEffect(() => {
    if (open || checklist || !restoreFocusRef.current) return;
    if (openerRef.current?.isConnected) openerRef.current.focus();
    openerRef.current = null;
    restoreFocusRef.current = false;
  }, [open, checklist]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setTitleHidden(!entry.isIntersecting), { rootMargin: "-56px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const photo = photoFor(b.slug);
  const stats = [
    { n: b.videoCount, label: b.videoCount === 1 ? "Resident video" : "Resident videos" },
    { n: counts.good, label: "Praised" },
    { n: counts.concern, label: "To watch" },
    { n: counts.once, label: "Early hints" },
  ];

  return (
    <>
      <div
        className={`fixed inset-x-0 top-0 z-30 transition duration-300 ${titleHidden ? "border-b border-line bg-bg/90 text-ink backdrop-blur" : "text-white"}`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
          <Link href={backHref} className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition ${titleHidden ? "hover:bg-surface" : "glass hover:bg-white/20"}`} aria-label="Back to search">
            <ArrowLeft size={20} />
          </Link>
          <p className={`min-w-0 flex-1 truncate font-display text-lg tracking-tight transition duration-300 ${titleHidden ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`} aria-hidden={!titleHidden}>
            {b.name}
          </p>
          <span className={`rounded-full transition ${titleHidden ? "" : "glass"}`}><ShareButton name={b.name} /></span>
        </div>
      </div>

      <section className="relative isolate overflow-hidden bg-accent-deep text-white">
        <div className="ken absolute inset-0 -z-10"><AreaImage photo={photo} seed={b.slug} eager /></div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/15 to-black/80" />
        <PhotoCredit photo={photo} className="absolute bottom-3 right-4 z-10 text-white/60" />
        <div className="mx-auto grid min-h-[78svh] max-w-6xl content-end gap-8 px-5 pb-10 pt-28 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <header>
            <p className="eyebrow fade-up text-white/85">{b.kind === "area" ? "Area" : "Building"} · {b.area}</p>
            <h1 ref={titleRef} className="display mt-4 text-[3.6rem] sm:text-[6rem]">
              <span className="rise-mask"><span className="rise" style={{ animationDelay: "150ms" }}>{b.name}</span></span>
            </h1>
            <p className="fade-up mt-4 max-w-md text-sm leading-6 text-white/80 sm:text-base" style={{ animationDelay: "450ms" }}>
              {b.latestVideoDate ? `What ${b.videoCount} public resident ${b.videoCount === 1 ? "video shows" : "videos show"}, latest from ${fmtDate(b.latestVideoDate)}.` : "No resident videos found yet."}
            </p>
          </header>
          <dl className="glass fade-up grid grid-cols-2 overflow-hidden rounded-[24px]" style={{ animationDelay: "600ms" }}>
            {stats.map(({ n, label }, i) => (
              <div key={label} className={`px-5 py-4 ${i % 2 ? "border-l border-white/15" : ""} ${i > 1 ? "border-t border-white/15" : ""}`}>
                <dd className="display text-5xl"><CountUp to={n} /></dd>
                <dt className="mt-1 text-[11px] uppercase tracking-wide text-white/75">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 pb-32">
        <Reveal><VideoMosaic videos={b.videos} /></Reveal>

        {b.note && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl border border-line bg-surface p-3 text-sm">
            <Info size={16} className="mt-0.5 shrink-0 text-accent" />
            {b.note}
          </p>
        )}

        {b.lowData && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-mixed-bg p-3 text-sm text-mixed">
            <Info size={16} className="mt-0.5 shrink-0" />
            {b.videoCount === 0 ? "No resident videos found yet. Grey means no data, not no problem." : "Few videos so far. Treat these findings as early signals, not a verdict."}
          </p>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
          <div className="min-w-0 space-y-6">
            <Reveal as="section" aria-labelledby="saying-title" className="rounded-[24px] bg-surface p-5 ring-1 ring-line sm:p-6">
              <p className="eyebrow text-sand-deep">Summary</p>
              <h2 id="saying-title" className="display mt-2 flex items-center gap-2 text-3xl">
                Residents are saying <Sparkles size={20} className="text-sand" />
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-6">
                {summary.map((line) => {
                  const tone = line.startsWith("Residents praise") ? "good" : line.startsWith("Watch out") ? "watch" : line.startsWith("Opinions") ? "mixed" : "none";
                  return (
                    <li key={line} className="flex gap-2.5">
                      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${tone === "good" ? "bg-good-bg text-good" : tone === "watch" ? "bg-watch-bg text-watch" : tone === "mixed" ? "bg-mixed-bg text-mixed" : "bg-none-bg text-none"}`}>
                        {tone === "good" ? <ThumbsUp size={11} /> : tone === "watch" || tone === "mixed" ? <AlertTriangle size={11} /> : <Info size={11} />}
                      </span>
                      {line}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Built from {b.videoCount} public resident {b.videoCount === 1 ? "video" : "videos"}. Not an official rating.</p>
            </Reveal>

            <section aria-labelledby="findings-title">
              <Reveal className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="findings-title" className="display text-4xl sm:text-5xl">What residents report</h2>
                <span className="text-xs text-muted">{known.length} of {b.tags.length} topics</span>
              </Reveal>
              <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filter by what matters to you">
                <button
                  aria-pressed={!focus}
                  onClick={() => setFocus(null)}
                  className={`chip ${!focus ? "chip-on" : ""}`}
                >
                  All <span className="chip-count">{known.length}</span>
                </button>
                {DEALBREAKERS.map((d) => {
                  const covered = d.tags.filter((id) => byId.get(id)?.state !== "none").length;
                  return (
                    <button key={d.id} aria-pressed={focus === d.id} onClick={() => setFocus(focus === d.id ? null : d.id)} className={`chip ${focus === d.id ? "chip-on" : ""}`}>
                      <Icon name={d.icon} size={14} /> {d.label} <span className="chip-count">{covered}/{d.tags.length}</span>
                    </button>
                  );
                })}
              </div>
              {focusDef && (
                <p className="mt-3 text-sm text-muted">
                  Everything that matters if you have a {focusDef.label.toLowerCase() === "work from home" ? "home office" : focusDef.label.toLowerCase()}, including topics nobody has filmed yet.
                </p>
              )}
              {visible.length ? (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {visible.map((t, i) => (
                    <Reveal as="li" key={t.tagId} delay={Math.min(i, 6) * 60}><FindingRow t={t} onOpen={(opener) => openTagFrom(t.tagId, opener)} /></Reveal>
                  ))}
                </ul>
              ) : (
                <div className="mt-3 rounded-2xl border border-dashed border-line p-5 text-center text-sm text-muted">
                  <VideoIcon size={22} className="mx-auto mb-2" aria-hidden="true" />
                  No findings yet. As residents post, topics will appear here.
                </div>
              )}

              {!focus && unknown.length > 0 && (
                <details className="group mt-3 rounded-2xl border border-line bg-surface">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                    <span>Not covered yet <span className="font-normal text-muted">· {unknown.length} topics</span></span>
                    <ChevronDown size={18} className="text-muted transition group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="space-y-3 border-t border-line px-4 pb-4 pt-3">
                    <p className="text-xs text-muted">No resident has filmed these yet. Grey means no data, not no problem.</p>
                    {CATEGORIES.map((cat) => {
                      const list = unknown.filter((t) => TAG_BY_ID[t.tagId].category === cat);
                      if (!list.length) return null;
                      return (
                        <div key={cat}>
                          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted">{cat}</h3>
                          <ul className="mt-1.5 flex flex-wrap gap-1.5">
                            {list.map((t) => (
                              <li key={t.tagId} className="inline-flex items-center gap-1.5 rounded-full bg-none-bg px-2.5 py-1 text-xs text-none">
                                <Icon name={TAG_BY_ID[t.tagId].icon} size={12} /> {TAG_BY_ID[t.tagId].label}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </details>
              )}
            </section>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-20">
            {b.listingSays.length > 0 && (
              <Reveal as="section" aria-labelledby="listing-title" className="rounded-[24px] bg-accent-deep p-5 text-white sm:p-6">
                <p className="eyebrow text-sand">Reality check</p>
                <h2 id="listing-title" className="display mt-2 text-3xl">Listing vs residents</h2>
                <p className="mt-1 text-xs text-white/65">What ads promise, checked against videos</p>
                <ul className="mt-3 space-y-2">
                  {b.listingSays.map((id) => {
                    const t = byId.get(id);
                    if (!t) return null;
                    const none = t.state === "none";
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          disabled={none}
                          onClick={(event) => openTagFrom(id, event.currentTarget)}
                          className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm transition ${none ? "cursor-default bg-white/[.06]" : "bg-white/10 hover:bg-white/20"}`}
                        >
                          <Icon name={TAG_BY_ID[id].icon} size={18} />
                          <span className="flex-1 font-medium">{TAG_BY_ID[id].label}</span>
                          {none ? <span className="text-xs text-white/60">Unverified</span> : <StatePill state={t.state} />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Reveal>
            )}
          </aside>
        </div>

        {b.videos.length > 3 && (
          <section className="mt-8" aria-labelledby="videos-title">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="videos-title" className="display text-4xl sm:text-5xl">All resident videos</h2>
              <span className="text-xs text-muted">Open on the original app</span>
            </div>
            <div className="no-scrollbar -mx-5 mt-3 flex gap-3 overflow-x-auto px-5 pb-2">{b.videos.map((v) => <VideoRailCard key={v.id} v={v} />)}</div>
          </section>
        )}
      </main>

      <div className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-3xl rounded-full bg-surface/90 pb-[env(safe-area-inset-bottom)] shadow-2xl ring-1 ring-line backdrop-blur-xl sm:inset-x-6">
        <div className="flex items-center gap-3 py-2 pl-6 pr-2">
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg leading-tight tracking-tight">{checkCount} things to check</p>
            <p className="truncate text-xs text-muted">Before you sign at {b.name}</p>
          </div>
          <button
            onClick={(event) => {
              openerRef.current = event.currentTarget;
              restoreFocusRef.current = false;
              setChecklist(true);
            }}
            className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 font-semibold text-white shadow-lg transition hover:bg-sand hover:text-ink active:scale-[.98]"
          >
            <CheckSquare size={18} /> <span className="sm:hidden">Checklist</span><span className="hidden sm:inline">Viewing checklist</span>
          </button>
        </div>
      </div>

      {openTag && <EvidenceSheet t={openTag} videos={videos} onClose={closeModal} />}
      {checklist && <Checklist b={b} onClose={closeModal} />}
    </>
  );
}

