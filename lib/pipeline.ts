import { searchContents, postUrl, type OrianeContent } from "./oriane";
import { classifySpeaker, extractFindings } from "./tagger";
import { aggregate } from "./aggregate";
import { hasLLM, prefilter, extractBatch, type Extraction } from "./llm";
import type { Building, Evidence, Video } from "./types";

export interface Target {
  slug: string;
  name: string;
  area: string;
  kind: "area" | "building";
  aliases: string[];
  listingSays: string[];
}

export type Progress = (msg: { stage: string; found?: number }) => void;

function textOf(c: OrianeContent) {
  return `${c.title ?? ""} ${c.caption ?? ""} ${c.media?.[0]?.transcript ?? ""}`.toLowerCase();
}

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const RES = ["my apartment", "my building", "i live", "we live", "living in", "moved to", "my rent", "tenant", "landlord", "pros and cons", "neighbourhood", "neighborhood", "apartment tour", "my flat", "my home", "the community", "live here", "lived in"];

export async function runPipeline(t: Target, opts: { candidates: number; detailed: number; strict?: boolean }, progress: Progress = () => {}): Promise<Building> {
  const since = new Date(Date.now() - 2 * 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  progress({ stage: "Searching videos" });
  const basic = await searchContents(
    {
      operator: "and",
      filters: { publishedAt: { after: since }, hasTranscript: true },
      queries: [
        { operator: "or", filters: { caption: { includesExactly: { values: t.aliases } }, transcript: { includesExactly: { values: t.aliases } } } },
        { operator: "or", filters: { locationCountryCode: { includes: ["AE"] }, caption: { includesExactly: { values: ["dubai"] } }, transcript: { includesExactly: { values: ["dubai"] } } } },
        ...(opts.strict ? [{ operator: "or", filters: { caption: { includesExactly: { values: RES } }, transcript: { includesExactly: { values: RES } } } }] : []),
      ],
    },
    { limit: opts.candidates, projection: "basic" },
  );
  progress({ stage: "Searching videos", found: basic.data.results.length });
  const excludedIds = new Set(
    basic.data.results.filter((c) => ["agent", "advert"].includes(classifySpeaker(c))).map((c) => c.id),
  );
  let pre = basic.data.results.filter((c) => c.viewsCount && !["agent", "advert"].includes(classifySpeaker(c)));
  if (hasLLM() && !opts.strict) {
    const keep = await prefilter(t.name, pre);
    const byId = new Map(pre.map((c) => [c.id, c]));
    pre = keep.map((id) => byId.get(id)!);
  }
  progress({ stage: "Filtering residents", found: pre.length });
  progress({ stage: "Watching videos", found: pre.length });
  const ids = pre.slice(0, opts.detailed).map((c) => c.id);
  let detailed: OrianeContent[] = [];
  if (ids.length) {
    const d = await searchContents({ operator: "and", filters: { id: { includes: ids } } }, { limit: ids.length, projection: "default" });
    detailed = d.data.results;
  }
  const aliases = t.aliases.map((a) => a.toLowerCase());
  const relevant = detailed.filter((c) => aliases.some((a) => textOf(c).includes(a)) && c.profileHandle && c.platform && c.viewsCount != null && c.publishedAt);
  progress({ stage: "Reading transcripts", found: relevant.length });
  const llm = new Map<string, Extraction>();
  const failed = new Set<string>();
  if (hasLLM() && relevant.length) {
    for (let i = 0; i < relevant.length; i += 6) {
      try {
        const part = await extractBatch(t.name, relevant.slice(i, i + 6));
        part.forEach((v, k) => llm.set(k, v));
      } catch (err) {
        console.error("extract failed", String(err).slice(0, 160));
        relevant.slice(i, i + 6).forEach((c) => failed.add(c.id));
      }
    }
  }
  const extracted = relevant.map((c) => {
    const e = llm.get(c.id);
    return e ? { c, ...e } : { c, relevant: !hasLLM() || failed.has(c.id), speakerType: classifySpeaker(c), findings: extractFindings(c) };
  });
  const videos: Video[] = [];
  const findings: Evidence[] = [];
  for (const { c, relevant: rel, speakerType, findings: f } of extracted) {
    if (speakerType === "agent" || speakerType === "advert") excludedIds.add(c.id);
    if (!rel) continue;
    videos.push({
      id: c.id,
      url: postUrl(c),
      platform: c.platform,
      platformId: c.platformId,
      creatorHandle: c.profileHandle,
      creatorName: c.profileDisplayName,
      views: c.viewsCount!,
      publishedAt: c.publishedAt,
      thumbnailUrl: c.thumbnailMediaUrl,
      caption: (c.title || c.caption || "").slice(0, 200),
      speakerType,
    });
    findings.push(...f);
  }
  if (process.env.DEBUG) for (const x of extracted) console.log("  >", x.relevant, x.speakerType, x.c.profileHandle, x.findings.map((f) => `${f.tagId}:${f.sentiment}`).join(","));
  progress({ stage: "Building tags", found: videos.length });
  const checked = basic.data.results.length;
  const adsOrAgents = excludedIds.size;
  return finalize(t, videos, findings, {
    checked,
    adsOrAgents,
    unrelated: Math.max(0, checked - adsOrAgents - videos.length),
  });
}

export function mergeBuildings(a: Building, b: Building): Building {
  const videos = new Map<string, Video>();
  [...a.videos, ...b.videos].forEach((v) => videos.set(v.id, v));
  const all = [...videos.values()];
  const findings = [...a.tags, ...b.tags].flatMap((t) => t.evidence);
  const seen = new Set<string>();
  const uniq = findings.filter((f) => { const k = `${f.tagId}|${f.videoId}`; if (seen.has(k)) return false; seen.add(k); return true; });
  return finalize(a, all, uniq);
}

function finalize(
  t: Pick<Building, "slug" | "name" | "area" | "kind" | "listingSays">,
  videos: Video[],
  findings: Evidence[],
  searchStats?: Building["searchStats"],
): Building {
  const tags = aggregate(videos, findings);
  const used = new Set(tags.flatMap((s) => s.evidence.map((e) => e.videoId)));
  const shown = videos.filter((v) => used.has(v.id)).sort((x, y) => y.views - x.views);
  const latest = shown.reduce<string | null>((m, v) => (!m || v.publishedAt > m ? v.publishedAt : m), null);
  const creators = new Set(shown.map((v) => v.creatorHandle.toLowerCase())).size;
  return {
    slug: t.slug, name: t.name, area: t.area, kind: t.kind, listingSays: t.listingSays,
    videoCount: shown.length, latestVideoDate: latest, lowData: creators < 5, tags, videos: shown,
    coverThumbnail: shown.find((v) => v.thumbnailUrl)?.thumbnailUrl ?? null,
    ...(searchStats ? { searchStats } : {}),
  };
}
