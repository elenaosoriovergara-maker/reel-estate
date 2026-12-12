import { TAGS } from "./tags";
import type { Evidence, SpeakerType, TagId, WebPost } from "./types";
import type { OrianeContent } from "./oriane";

const MODELS = (process.env.GEMINI_MODELS || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-flash-lite-latest,gemini-2.5-flash-lite").split(",");
let turn = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function hasLLM() {
  return !!process.env.GEMINI_API_KEY;
}

async function gemini<T>(prompt: string, schema: object): Promise<T> {
  let last: unknown;
  for (let attempt = 0; attempt < 8; attempt++) {
    const model = MODELS[turn++ % MODELS.length];
    try {
      return await geminiOnce<T>(model, prompt, schema);
    } catch (e) {
      last = e;
      await sleep(String(e).includes("429") ? 1500 : 500);
    }
  }
  throw last;
}

async function geminiOnce<T>(model: string, prompt: string, schema: object): Promise<T> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": process.env.GEMINI_API_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: schema, temperature: 0 },
    }),
  });
  const j = await res.json();
  const text = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
  if (!res.ok || !text) throw new Error(`Gemini failed: ${res.status} ${JSON.stringify(j).slice(0, 200)}`);
  return JSON.parse(text);
}

export async function prefilter(place: string, items: OrianeContent[]): Promise<string[]> {
  if (!items.length) return [];
  const list = items
    .map((c) => `${c.id} | @${c.profileHandle} | ${(c.title || c.caption || "").replace(/\s+/g, " ").slice(0, 220)}`)
    .join("\n");
  const prompt = `We want public social videos that tell a renter what it is really like to live in "${place}" in Dubai: residents or visitors showing or talking about their apartment, building, community, daily life, walks, commute, traffic, noise, construction, amenities, pets, costs or problems there, including "which area should I live in" comparisons that discuss ${place}, and local news about living conditions there (fires, floods, construction). Be inclusive when unsure. Exclude: estate agents, property listings or investment pitches, developer marketing, ads/sponsored posts, restaurant, cafe, food, salon, shop or event promos and food reviews, news unrelated to living conditions, and posts where "${place}" is not the Dubai location (e.g. JVC the electronics brand). Return the ids to keep, most useful first.\n\n${list}`;
  const out = await gemini<{ keep: string[] }>(prompt, {
    type: "object",
    properties: { keep: { type: "array", items: { type: "string" } } },
    required: ["keep"],
  });
  const valid = new Set(items.map((c) => c.id));
  return out.keep.filter((id) => valid.has(id));
}

export interface Extraction {
  relevant: boolean;
  speakerType: SpeakerType;
  findings: Evidence[];
}

const TAG_LIST = TAGS.map((t) => `${t.id} (${t.label})`).join(", ");

function block(c: OrianeContent): string {
  const m = c.media?.[0];
  const onScreen = Array.isArray(m?.onScreenText) ? (m!.onScreenText as unknown as string[]).join(" ") : m?.onScreenText ?? "";
  return `### VIDEO ${c.id}
Creator: @${c.profileHandle}
Caption: ${((c.title ?? "") + " " + (c.caption ?? "")).replace(/\s+/g, " ").slice(0, 500)}
On-screen text: ${String(onScreen).replace(/\s+/g, " ").slice(0, 400)}
Visual tags: ${(m?.tags ?? []).join(", ").slice(0, 300)}
Transcript: ${(m?.transcript ?? "").replace(/\s+/g, " ").slice(0, 2500)}`;
}

export async function extractBatch(place: string, items: OrianeContent[]): Promise<Map<string, Extraction>> {
  const prompt = `You analyse public social videos about "${place}" (Dubai) for a renter-facing app that shows what residents really experience.
For EACH video return:
1. relevant: true only if the video actually tells a renter something about living in / visiting ${place} in Dubai (home, building, community, commute, amenities, problems). Food/restaurant/shop promos are NOT relevant.
2. speakerType: resident (lives or lived there), visitor, agent (selling/renting/marketing property), advert (promotes a business/product).
3. findings: only for these fixed tags: ${TAG_LIST}. Add a finding only when the video clearly shows or says something about that topic in ${place}. sentiment: good or problem (for traffic, construction, leaks, mould, pests, crowding, chiller: presence is a problem). evidenceType: seen (visible on screen) or said (spoken/caption). quote: max 12 words copied verbatim from transcript/caption (English if available), no unit numbers or people's full names. confidence 0-1.
Do not invent. Fewer, solid findings beat many weak ones.

${items.map(block).join("\n\n")}`;
  const out = await gemini<{ videos: (Extraction & { id: string })[] }>(prompt, {
    type: "object",
    properties: {
      videos: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            relevant: { type: "boolean" },
            speakerType: { type: "string", enum: ["resident", "visitor", "agent", "advert"] },
            findings: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  tagId: { type: "string", enum: TAGS.map((t) => t.id) },
                  sentiment: { type: "string", enum: ["good", "problem"] },
                  evidenceType: { type: "string", enum: ["seen", "said"] },
                  quote: { type: "string" },
                  confidence: { type: "number" },
                },
                required: ["tagId", "sentiment", "evidenceType", "quote", "confidence"],
              },
            },
          },
          required: ["id", "relevant", "speakerType", "findings"],
        },
      },
    },
    required: ["videos"],
  });
  const map = new Map<string, Extraction>();
  for (const v of out.videos) {
    map.set(v.id, {
      relevant: v.relevant,
      speakerType: v.speakerType,
      findings: v.findings.map((f) => ({ ...f, videoId: v.id, quote: f.quote.replace(/\b\d{3,}\b/g, "…").split(/\s+/).slice(0, 12).join(" ") })),
    });
  }
  return map;
}

export async function extractWebPosts(
  place: string,
  pages: { url: string; title: string; text: string; snippet?: boolean }[],
): Promise<WebPost[]> {
  if (!pages.length) return [];
  const prompt = `Review public web pages about "${place}" in Dubai for a renter-facing app.
For each page return its URL, whether it is relevant, its publication date as YYYY-MM-DD or null, and up to two posts.
Mark a page relevant only when its text contains a clearly firsthand account by a resident or tenant of ${place}, Dubai. The author's own experience must be explicit in the page text, or the page must clearly identify the text as a resident review. Do not infer residency from the page title, location mention, or generic statements about residents.
Exclude real-estate agents, brokers, SEO/community guides, property blogs, listings, developer marketing, hotels and tourism, generic pros-and-cons summaries, questions that do not describe the author's own experience, and pages where ${place} is not the Dubai location.
Each post must contain a verbatim quote of 12 words or fewer from that page, with no unit or door numbers and no full names; one of these tag IDs only: ${TAGS.map((tag) => tag.id).join(", ")}; and sentiment good, problem, or neutral.
Only quote the resident's own words, never generalized guide statements. Use an empty posts array for irrelevant pages. Return one result per input URL in the same order.

${pages.map((page) => `### PAGE ${page.url}\nTitle: ${page.title}\nText${page.snippet ? " (search snippet, an excerpt of a user post)" : " (markdown)"}:\n${page.text.slice(0, 6000)}`).join("\n\n")}`;
  const out = await gemini<{
    pages: {
      url: string;
      relevant: boolean;
      date: string | null;
      posts: { quote: string; tagIds: string[]; sentiment: WebPost["sentiment"] }[];
    }[];
  }>(prompt, {
    type: "object",
    properties: {
      pages: {
        type: "array",
        items: {
          type: "object",
          properties: {
            url: { type: "string" },
            relevant: { type: "boolean" },
            date: { type: "string", nullable: true },
            posts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  quote: { type: "string" },
                  tagIds: { type: "array", items: { type: "string", enum: TAGS.map((tag) => tag.id) } },
                  sentiment: { type: "string", enum: ["good", "problem", "neutral"] },
                },
                required: ["quote", "tagIds", "sentiment"],
              },
            },
          },
          required: ["url", "relevant", "date", "posts"],
        },
      },
    },
    required: ["pages"],
  });

  const pageByUrl = new Map(pages.map((page) => [page.url, page]));
  const validTags = new Set(TAGS.map((tag) => tag.id));
  const posts: WebPost[] = [];
  for (const result of out.pages) {
    const page = pageByUrl.get(result.url);
    if (!page || !result.relevant) continue;
    let site: string;
    try {
      site = new URL(page.url).hostname.replace(/^www\./i, "");
    } catch {
      continue;
    }
    const parsedDate = typeof result.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(result.date)
      ? new Date(`${result.date}T00:00:00Z`)
      : null;
    const date = parsedDate && !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === result.date
      ? result.date
      : null;
    for (const item of result.posts.slice(0, 2)) {
      const quote = item.quote.trim();
      const normalizedQuote = quote.replace(/\s+/g, " ").trim().toLowerCase();
      const normalizedText = page.text.replace(/\s+/g, " ").trim().toLowerCase();
      if (!quote || quote.split(/\s+/).length > 12 || !normalizedText.includes(normalizedQuote)) continue;
      const tagIds = item.tagIds.filter((id): id is TagId => validTags.has(id));
      const sentiment = ["good", "problem", "neutral"].includes(item.sentiment) ? item.sentiment : "neutral";
      posts.push({ url: page.url, site, title: page.title, date, quote, tagIds, sentiment, fromSnippet: page.snippet || undefined });
      if (posts.length >= 8) return posts;
    }
  }
  return posts;
}
