"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckSquare, Quote, Video as VideoIcon, Eye, MessageSquare, X, ThumbsUp, AlertTriangle, Info, Sparkles } from "lucide-react";
import type { Building, TagSummary, Video } from "@/lib/types";
import { CATEGORIES, TAG_BY_ID } from "@/lib/tags";
import { DEALBREAKERS } from "@/lib/dealbreakers";
import { fmtDate } from "@/lib/format";
import { summarize } from "@/lib/summary";
import { Icon } from "./Icon";
import { StatePill, STATE_META } from "./StatePill";
import { VideoMeta, VideoRailCard, VideoThumb } from "./VideoCard";
import { WebPosts } from "./WebPosts";

function categoryId(category: string) {
  return `category-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function TagTile({ t, onOpen, highlight }: { t: TagSummary; onOpen: (opener: HTMLButtonElement) => void; highlight: boolean }) {
  const def = TAG_BY_ID[t.tagId];
  const m = STATE_META[t.state];
  const disabled = t.state === "none";
  return (
    <button
      type="button"
      onClick={(event) => onOpen(event.currentTarget)}
      disabled={disabled}
      aria-label={`${def.label}: ${m.label}. ${t.summaryLine}`}
      className={`flex min-h-[112px] flex-col items-start gap-2 rounded-[20px] border p-3 text-left shadow-sm transition ${m.cls} ${
        disabled ? "cursor-default opacity-70" : "hover:shadow-md active:scale-[.98]"
      } ${highlight ? "ring-2 ring-accent ring-offset-1" : ""}`}
    >
      <span className="flex w-full items-center justify-between">
        <Icon name={def.icon} size={20} />
        {t.videoCount > 0 && <span className="text-[11px] font-semibold">{t.videoCount} {t.videoCount === 1 ? "video" : "videos"}</span>}
      </span>
      <span className="text-sm font-semibold leading-tight text-ink">{def.label}</span>
      <span className="text-[11px] leading-tight">{disabled ? "No data" : m.label}</span>
    </button>
  );
}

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

function EvidenceSheet({ t, videos, onClose }: { t: TagSummary; videos: Map<string, Video>; onClose: () => void }) {
  const def = TAG_BY_ID[t.tagId];
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useSheetFocus(panelRef, closeRef, onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <button className="absolute inset-0 bg-black/40" aria-label="Close" onClick={onClose} tabIndex={-1} />
      <div ref={panelRef} tabIndex={-1} className="sheet-in relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-2xl sm:rounded-3xl">
        <div className="sticky top-0 z-10 -mx-5 -mt-5 mb-3 bg-surface px-5 pb-3 pt-3">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-bg"><Icon name={def.icon} size={22} /></span>
              <div>
                <h2 id="sheet-title" className="font-display text-lg font-semibold">{def.label}</h2>
                <StatePill state={t.state} />
              </div>
            </div>
            <button ref={closeRef} onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full hover:bg-bg" aria-label="Close evidence"><X size={20} /></button>
          </div>
        </div>
        <p className="mt-4 text-sm">{t.summaryLine}.</p>
        {t.state === "once" && <p className="mt-1 text-xs text-muted">Only one video so far — treat as a hint, not a pattern.</p>}
        <ul className="mt-4 space-y-3">
          {t.evidence.map((e) => {
            const v = videos.get(e.videoId);
            if (!v) return null;
            return (
              <li key={e.videoId} className="rounded-2xl border border-line p-3">
                <a href={v.url} target="_blank" rel="noopener noreferrer" className="flex gap-3" aria-label={`Watch on original platform: video by @${v.creatorHandle}`}>
                  <VideoThumb v={v} className="aspect-[3/4] w-24 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${e.sentiment === "good" ? "bg-good-bg text-good" : "bg-watch-bg text-watch"}`}>
                        {e.sentiment === "good" ? <ThumbsUp size={11} /> : <AlertTriangle size={11} />} {e.sentiment === "good" ? "Positive" : "Problem"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-bg px-2 py-0.5 text-[11px] font-medium text-muted">
                        {e.evidenceType === "seen" ? <Eye size={11} /> : <MessageSquare size={11} />}
                        {e.evidenceType === "seen" ? "Seen in video" : `Said by ${v.speakerType === "advert" ? "advertiser" : v.speakerType}`}
                      </span>
                    </div>
                    <p className="flex gap-1 text-sm italic"><Quote size={12} className="mt-1 shrink-0 text-muted" />“{e.quote}”</p>
                    <VideoMeta v={v} />
                  </div>
                </a>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-[11px] text-muted">Videos open on the original platform. We never download or re-host them.</p>
      </div>
    </div>
  );
}

function Checklist({ b, onClose }: { b: Building; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useSheetFocus(panelRef, closeRef, onClose);
  const items = b.tags
    .filter((t) => t.state === "watch" || t.state === "mixed" || (t.state === "once" && t.problemCount > 0))
    .map((t) => ({ t, q: `Ask about ${TAG_BY_ID[t.tagId].label.toLowerCase()}: ${t.summaryLine.toLowerCase()}.` }));
  const unknown = b.tags.filter((t) => t.state === "none" && b.listingSays.includes(t.tagId));
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Viewing checklist">
      <button className="absolute inset-0 bg-black/40" aria-label="Close" onClick={onClose} tabIndex={-1} />
      <div ref={panelRef} tabIndex={-1} className="sheet-in relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-5 sm:rounded-3xl">
        <div className="flex min-h-11 items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Viewing checklist</h2>
          <button ref={closeRef} onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full hover:bg-bg" aria-label="Close checklist"><X size={20} /></button>
        </div>
        <p className="mt-1 text-sm text-muted">Check these in person at {b.name}.</p>
        <ul className="mt-4 space-y-2">
          {items.map(({ t, q }) => (
            <li key={t.tagId}>
              <label className="flex items-start gap-3 rounded-xl border border-line p-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
                <span><Icon name={TAG_BY_ID[t.tagId].icon} size={14} className="mr-1 inline" />{q}</span>
              </label>
            </li>
          ))}
          {unknown.map((t) => (
            <li key={t.tagId}>
              <label className="flex items-start gap-3 rounded-xl border border-dashed border-line p-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
                <span>Listing says {TAG_BY_ID[t.tagId].label.toLowerCase()} — no resident video yet. See it yourself.</span>
              </label>
            </li>
          ))}
          {["Run every tap and the shower for a minute.", "Visit at rush hour and after 10pm.", "Look under sinks and around AC vents for stains."].map((s) => (
            <li key={s}>
              <label className="flex items-start gap-3 rounded-xl border border-line p-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
                <span>{s}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function BuildingView({ b, backHref = "/" }: { b: Building; backHref?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [checklist, setChecklist] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef(false);
  const [focus, setFocus] = useState<string | null>(null);
  const videos = useMemo(() => new Map(b.videos.map((v) => [v.id, v])), [b.videos]);
  const byId = useMemo(() => new Map(b.tags.map((t) => [t.tagId, t])), [b.tags]);
  const focusTags = new Set<string>(focus ? DEALBREAKERS.find((d) => d.id === focus)?.tags ?? [] : []);
  const loves = b.tags.filter((t) => t.state === "good").sort((a, c) => c.videoCount - a.videoCount).slice(0, 3);
  const watch = b.tags.filter((t) => t.state === "watch" || t.state === "mixed").sort((a, c) => c.problemCount - a.problemCount).slice(0, 3);
  const summary = summarize(b);
  const openTag = open ? byId.get(open) : null;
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

  return (
    <main className="mx-auto max-w-5xl px-5 pb-10 pt-4">
      <Link href={backHref} className="inline-flex min-h-11 items-center gap-1 rounded-full py-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} /> Search</Link>

      {b.videos.length > 0 && (
        <section className="no-scrollbar -mx-5 mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pb-1" aria-label="Recent resident videos">
          {b.videos.slice(0, 5).map((video) => (
            <a
              key={video.id}
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-[27vw] max-w-[180px] shrink-0 snap-start"
              aria-label={`Open ${video.platform} video by @${video.creatorHandle}, ${video.views} views`}
            >
              <VideoThumb v={video} className="aspect-[3/4] rounded-[20px]" showViews />
            </a>
          ))}
        </section>
      )}

      <header className="mt-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">{b.kind === "area" ? "Area" : "Building"} · {b.area}</p>
        <h1 className="mt-1 font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">{b.name}</h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <VideoIcon size={14} /> {b.videoCount} resident {b.videoCount === 1 ? "video" : "videos"}{b.latestVideoDate ? ` · latest ${fmtDate(b.latestVideoDate)}` : ""}
        </p>
        {b.lowData && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-mixed-bg p-3 text-sm text-mixed">
            <Info size={16} className="mt-0.5 shrink-0" /> {b.videoCount === 0 ? "No resident videos found yet. Grey means no data, not no problem." : "Few videos so far. Treat these tags as early signals, not a verdict."}
          </p>
        )}
      </header>

      <section aria-labelledby="saying-title" className="mt-5 rounded-[20px] border border-line bg-surface p-4 shadow-sm">
        <h2 id="saying-title" className="flex items-center gap-2 font-display text-lg font-semibold"><Sparkles size={18} className="text-accent" /> Residents are saying</h2>
        <div className="mt-2 space-y-1.5 text-sm leading-6">
          {summary.map((line) => <p key={line}>{line}</p>)}
        </div>
        <p className="mt-3 text-xs text-muted">Summary built from {b.videoCount} public resident {b.videoCount === 1 ? "video" : "videos"}. Not an official rating.</p>
      </section>

      <section className="mt-5 rounded-[20px] border border-line bg-surface p-4 shadow-sm" aria-labelledby="glance-title">
        <h2 id="glance-title" className="font-display text-lg font-semibold">At a glance</h2>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-[10px] text-muted" aria-label="At-a-glance legend">
          {[
            ["Good", "bg-good"],
            ["Mixed", "bg-mixed"],
            ["Once", "bg-teal-200"],
            ["Watch", "bg-watch"],
            ["No data", "bg-stone-200"],
          ].map(([label, color]) => (
            <span key={label} className="inline-flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${color}`} aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
        <ul className="mt-2 divide-y divide-line">
          {CATEGORIES.map((category) => {
            const tags = b.tags.filter((tag) => TAG_BY_ID[tag.tagId].category === category);
            const good = tags.filter((tag) => tag.state === "good").length;
            const mixed = tags.filter((tag) => tag.state === "mixed").length;
            const once = tags.filter((tag) => tag.state === "once").length;
            const watchCount = tags.filter((tag) => tag.state === "watch").length;
            const noData = tags.filter((tag) => tag.state === "none").length;
            const label = [
              ...(good ? [`${good} good`] : []),
              ...(mixed ? [`${mixed} mixed`] : []),
              ...(once ? [`${once} once`] : []),
              ...(watchCount ? [`${watchCount} watch`] : []),
            ];
            const firstTag = tags[0];
            return (
              <li key={category}>
                <button
                  type="button"
                  className="flex min-h-[68px] w-full items-center gap-3 py-2 text-left"
                  onClick={() => {
                    document.getElementById(categoryId(category))?.scrollIntoView({
                      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                      block: "start",
                    });
                  }}
                  aria-label={`Jump to ${category} tags`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      {firstTag && <Icon name={TAG_BY_ID[firstTag.tagId].icon} size={16} />}
                      {category}
                      <span className="ml-auto text-right text-[10px] font-medium text-muted">
                        {label.length ? label.join(" · ") : "No data yet"}
                      </span>
                    </span>
                    <span className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-stone-200" aria-hidden="true">
                      {good > 0 && <span className="bg-good" style={{ width: `${(good / tags.length) * 100}%` }} />}
                      {mixed > 0 && <span className="bg-mixed" style={{ width: `${(mixed / tags.length) * 100}%` }} />}
                      {once > 0 && <span className="bg-teal-200" style={{ width: `${(once / tags.length) * 100}%` }} />}
                      {watchCount > 0 && <span className="bg-watch" style={{ width: `${(watchCount / tags.length) * 100}%` }} />}
                      {noData > 0 && <span className="bg-stone-200" style={{ width: `${(noData / tags.length) * 100}%` }} />}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-label="Listing vs residents" className="mt-5 rounded-[20px] border border-line bg-surface p-4 shadow-sm">
        <div className="grid grid-cols-[1fr_1fr] gap-3 text-xs font-semibold uppercase tracking-wide text-muted">
          <span>Listing says</span><span>Residents show</span>
        </div>
        <ul className="mt-2 divide-y divide-line">
          {b.listingSays.map((id) => {
            const t = byId.get(id)!;
            return (
              <li key={id} className="grid grid-cols-[1fr_1fr] items-center gap-3 py-2 text-sm">
                <span className="flex items-center gap-2"><Icon name={TAG_BY_ID[id].icon} size={16} /> {TAG_BY_ID[id].label}</span>
                <button type="button" disabled={t.state === "none"} onClick={() => setOpen(id)} className="min-h-11 justify-self-start"><StatePill state={t.state} /></button>
              </li>
            );
          })}
        </ul>
      </section>

      {(loves.length > 0 || watch.length > 0) && (
        <section className="mt-5 grid gap-3 sm:grid-cols-2">
          {loves.length > 0 && (
            <div className="rounded-[20px] bg-good-bg p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-good"><ThumbsUp size={16} /> Residents love</h2>
              <ul className="mt-2 space-y-1">{loves.map((t) => <li key={t.tagId}><button className="min-h-11 text-left text-sm underline-offset-2 hover:underline" onClick={() => setOpen(t.tagId)}>{TAG_BY_ID[t.tagId].label} — {t.summaryLine}</button></li>)}</ul>
            </div>
          )}
          {watch.length > 0 && (
            <div className="rounded-[20px] bg-watch-bg p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-watch"><AlertTriangle size={16} /> Watch out</h2>
              <ul className="mt-2 space-y-1">{watch.map((t) => <li key={t.tagId}><button className="min-h-11 text-left text-sm underline-offset-2 hover:underline" onClick={() => setOpen(t.tagId)}>{TAG_BY_ID[t.tagId].label} — {t.summaryLine}</button></li>)}</ul>
            </div>
          )}
        </section>
      )}

      <div className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5" role="group" aria-label="Highlight what matters to you">
        {DEALBREAKERS.map((d) => (
          <button key={d.id} aria-pressed={focus === d.id} onClick={() => setFocus(focus === d.id ? null : d.id)}
            className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm ${focus === d.id ? "border-accent bg-accent text-white" : "border-line bg-surface"}`}>
            <Icon name={d.icon} size={14} /> {d.label}
          </button>
        ))}
      </div>

      <section className="mt-4 space-y-6" aria-label="Tags by category">
        {CATEGORIES.map((cat) => {
          const tags = b.tags.filter((t) => TAG_BY_ID[t.tagId].category === cat);
          return (
            <div key={cat} id={categoryId(cat)} className="scroll-mt-4">
              <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold">
                {tags[0] && <span className="grid h-8 w-8 place-items-center rounded-xl bg-surface shadow-sm"><Icon name={TAG_BY_ID[tags[0].tagId].icon} size={17} /></span>}
                {cat}
              </h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {tags.map((t) => (
                  <TagTile
                    key={t.tagId}
                    t={t}
                    onOpen={(opener) => {
                      openerRef.current = opener;
                      restoreFocusRef.current = false;
                      setOpen(t.tagId);
                    }}
                    highlight={focusTags.has(t.tagId)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {b.videos.length > 0 && (
        <section className="mt-8" aria-label="Resident videos">
          <h2 className="mb-3 font-display text-lg font-semibold">Resident videos</h2>
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2">{b.videos.map((v) => <VideoRailCard key={v.id} v={v} />)}</div>
        </section>
      )}
      <WebPosts posts={b.webPosts ?? []} />

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 p-3 backdrop-blur">
        <div className="mx-auto max-w-5xl">
        <button
          onClick={(event) => {
            openerRef.current = event.currentTarget;
            restoreFocusRef.current = false;
            setChecklist(true);
          }}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-5 font-semibold text-white"
        >
            <CheckSquare size={18} /> Viewing checklist
          </button>
        </div>
      </div>

      {openTag && <EvidenceSheet t={openTag} videos={videos} onClose={closeModal} />}
      {checklist && <Checklist b={b} onClose={closeModal} />}
    </main>
  );
}
