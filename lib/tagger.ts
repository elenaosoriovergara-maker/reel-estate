import { TAGS } from "./tags";
import type { Evidence, SpeakerType, Sentiment } from "./types";
import type { OrianeContent } from "./oriane";

const NEG = ["bad", "terrible", "worst", "awful", "problem", "problems", "issue", "issues", "broken", "never", "hard", "difficult", "expensive", "nightmare", "hate", "slow", "dirty", "noisy", "crowded", "horrible", "annoying", "complain", "complaint", "nobody", "impossible", "struggle", "waiting", "wait", "stuck", "pay", "paying", "extra", "high", "cramped", "small", "limited", "lack", "no", "not", "don't", "doesn't", "isn't", "can't", "cannot", "won't"];
const POS = ["great", "amazing", "love", "loved", "best", "nice", "beautiful", "easy", "convenient", "clean", "quiet", "close", "free", "perfect", "good", "stunning", "incredible", "fantastic", "spacious", "huge", "safe", "peaceful", "included", "walking", "enjoy", "favourite", "favorite", "gorgeous", "lovely", "awesome"];
const NEGATORS = ["no", "not", "never", "without", "zero", "don't", "doesn't", "isn't", "wasn't"];

const AD_RE = /\b(for sale|for rent|to rent|dm (me|us)|whatsapp|wa\.me|call (us|now|me)|book (now|a viewing|your)|off[- ]?plan|payment plan|roi|handover|starting from|aed\s?[\d,.]+|price[sd]? from|brokerage|listing|enquire|inquire|link in bio|promo|% off|discount|order now|use code|sponsored|ad\b|#ad\b|investment|investor|launch)/i;
const AGENT_HANDLE_RE = /(propert|realty|real.?estate|homes|estate|invest|broker|developer|capital|living|residences|dxbhomes|realtor)/i;
const VISITOR_RE = /\b(staycation|visited|visiting|hotel|tourist|holiday|vacation|trip to)\b/i;

export function classifySpeaker(c: OrianeContent): SpeakerType {
  const cap = `${c.title ?? ""} ${c.caption ?? ""}`;
  const isAd = AD_RE.test(cap);
  if (AGENT_HANDLE_RE.test(c.profileHandle) && isAd) return "agent";
  if (isAd) return /(propert|apartment|bedroom|\bbr\b|villa|studio|unit)/i.test(cap) ? "agent" : "advert";
  if (VISITOR_RE.test(cap)) return "visitor";
  return "resident";
}

function words(s: string): string[] {
  return s.toLowerCase().replace(/[^\p{L}\p{N}'\s/-]/gu, " ").split(/\s+/).filter(Boolean);
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sanitize(q: string): string {
  return q
    .replace(/\b\d{3,}\b/g, "…")
    .replace(/\b(unit|apt|apartment|flat|door)\s*#?\s*\d+\w*/gi, "$1 …")
    .trim();
}

function quoteAround(text: string, idx: number, len: number): string {
  const before = text.slice(0, idx).split(/\s+/).filter(Boolean);
  const kw = text.slice(idx, idx + len);
  const after = text.slice(idx + len).split(/\s+/).filter(Boolean);
  const take = 11 - kw.split(/\s+/).length + 1;
  const pre = before.slice(-Math.floor(take / 2));
  const post = after.slice(0, take - pre.length);
  return sanitize([...pre, kw, ...post].join(" ").replace(/\s+/g, " ")).split(" ").slice(0, 12).join(" ");
}

function sentimentAt(text: string, idx: number, len: number, defaultProblem: boolean, kw: string): Sentiment | null {
  const pre = words(text.slice(Math.max(0, idx - 60), idx)).slice(-6);
  const post = words(text.slice(idx + len, idx + len + 60)).slice(0, 6);
  const window = [...pre, ...post];
  const negated = pre.slice(-3).some((w) => NEGATORS.includes(w));
  if (defaultProblem) return negated ? "good" : "problem";
  if (["quiet", "peaceful"].includes(kw)) return negated ? "problem" : "good";
  if (["noise", "noisy", "loud"].includes(kw)) return negated ? "good" : "problem";
  let score = 0;
  window.forEach((w, i) => {
    const prev = window[i - 1];
    if (POS.includes(w)) score += prev && NEGATORS.includes(prev) ? -1 : 1;
    else if (NEG.includes(w)) score -= 1;
  });
  if (score > 0) return "good";
  if (score < 0) return "problem";
  return null;
}

export function extractFindings(c: OrianeContent): Evidence[] {
  const media = c.media?.[0];
  const transcript = media?.transcript ?? "";
  const onScreen = [Array.isArray(media?.onScreenText) ? (media!.onScreenText as unknown as string[]).join(" ") : media?.onScreenText ?? "", ...(media?.tags ?? [])].join(" . ");
  const caption = `${c.title ?? ""} . ${c.caption ?? ""}`;
  const sources: { text: string; type: "said" | "seen"; base: number }[] = [
    { text: transcript, type: "said", base: 0.75 },
    { text: onScreen, type: "seen", base: 0.8 },
    { text: caption, type: "said", base: 0.6 },
  ];
  const out: Evidence[] = [];
  for (const tag of TAGS) {
    let best: Evidence | null = null;
    for (const src of sources) {
      if (!src.text) continue;
      for (const kw of tag.keywords) {
        const re = new RegExp(`(^|[^\\p{L}])(${escapeRe(kw)})(?=[^\\p{L}]|$)`, "giu");
        let m: RegExpExecArray | null;
        while ((m = re.exec(src.text))) {
          const idx = m.index + m[1].length;
          const s = sentimentAt(src.text, idx, kw.length, !!tag.defaultProblem, kw.toLowerCase());
          if (!s) continue;
          const conf = Math.min(0.95, src.base + (kw.includes(" ") ? 0.1 : 0));
          if (!best || conf > best.confidence) {
            best = { tagId: tag.id, videoId: c.id, sentiment: s, evidenceType: src.type, quote: quoteAround(src.text, idx, kw.length), confidence: conf };
          }
        }
      }
    }
    if (best) out.push(best);
  }
  return out;
}
