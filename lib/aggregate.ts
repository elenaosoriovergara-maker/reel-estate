import { TAGS } from "./tags";
import type { Evidence, TagState, TagSummary, Video } from "./types";

const MIN_CONF = 0.6;
const YEAR_MS = 365 * 24 * 3600 * 1000;

export function decideState(videoCount: number, goodW: number, probW: number): TagState {
  if (videoCount === 0) return "none";
  if (videoCount === 1) return "once";
  const total = goodW + probW;
  if (total > 0 && goodW / total >= 0.7) return "good";
  if (total > 0 && probW / total >= 0.7) return "watch";
  return "mixed";
}

export function summaryLine(state: TagState, n: number, good: number, problem: number): string {
  if (state === "none") return "Not found in resident videos";
  if (state === "once") return problem ? "1 video reports a problem" : "1 video reports it positively";
  if (state === "good") return `${good} of ${n} videos report it positively`;
  return `${problem} of ${n} videos report a problem`;
}

export function aggregate(videos: Video[], findings: Evidence[], now = Date.now()): TagSummary[] {
  const vById = new Map(videos.map((v) => [v.id, v]));
  return TAGS.map((tag) => {
    const ev = findings.filter((f) => {
      const v = vById.get(f.videoId);
      return f.tagId === tag.id && f.confidence >= MIN_CONF && v && (v.speakerType === "resident" || v.speakerType === "visitor");
    });
    // one finding per creator: cross-posts of the same clip on TikTok + Instagram count once
    const byCreator = new Map<string, Evidence>();
    for (const f of ev) {
      const k = vById.get(f.videoId)!.creatorHandle.toLowerCase();
      const prev = byCreator.get(k);
      if (!prev || f.confidence > prev.confidence) byCreator.set(k, f);
    }
    const kept = [...byCreator.values()].sort((a, b) => (vById.get(b.videoId)!.views - vById.get(a.videoId)!.views));
    let goodW = 0, probW = 0, good = 0, problem = 0;
    let latest: string | null = null;
    for (const f of kept) {
      const v = vById.get(f.videoId)!;
      const w = now - Date.parse(v.publishedAt) > YEAR_MS ? 0.5 : 1;
      if (f.sentiment === "good") { goodW += w; good++; } else { probW += w; problem++; }
      if (!latest || v.publishedAt > latest) latest = v.publishedAt;
    }
    const state = decideState(kept.length, goodW, probW);
    return {
      tagId: tag.id,
      state,
      videoCount: kept.length,
      goodCount: good,
      problemCount: problem,
      latestDate: latest,
      summaryLine: summaryLine(state, kept.length, good, problem),
      evidence: kept,
    };
  });
}
