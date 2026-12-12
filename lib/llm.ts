import { TAGS } from "./tags";
import type { Evidence, SpeakerType } from "./types";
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
  const prompt = `We want public social videos that tell a renter what it is really like to live in "${place}" in Dubai: residents or visitors showing or talking about their apartment, building, community, daily life, walks, commute, traffic, noise, construction, amenities, pets, costs or problems there, including "which area should I live in" comparisons that discuss ${place}, and local news about living conditions there (fires, floods, construction). Be inclusive when unsure — "${place}" may be a specific tower or community written with its parent area (e.g. "Ritaj DIP"), so keep videos that appear to be about a Dubai building or community with that name even if you don't recognise it. Exclude: estate agents, property listings or investment pitches, developer marketing, ads/sponsored posts, restaurant, cafe, food, salon, shop or event promos and food reviews, news unrelated to living conditions, and posts where "${place}" is not the Dubai location (e.g. JVC the electronics brand). Return the ids to keep, most useful first.\n\n${list}`;
  const out = await gemini<{ keep: string[] }>(prompt, {
    type: "object",
    properties: { keep: { type: "array", items: { type: "string" } } },
    required: ["keep"],
  });
  const valid = new Set(items.map((c) => c.id));
  return out.keep.filter((id) => valid.has(id));
}

export interface PlaceInfo {
  name: string;
  area: string;
  kind: "building" | "area";
  aliases: string[];
  areaAliases: string[];
  box?: { minLatitude: number; maxLatitude: number; minLongitude: number; maxLongitude: number };
}

export async function resolvePlace(query: string): Promise<PlaceInfo | null> {
  const out = await gemini<PlaceInfo>(
    `A user typed "${query}" into a Dubai renter app that searches resident videos about buildings and areas. Identify the place:
1. name: canonical English name (e.g. "Ritaj" -> "Ritaj", "the palm" -> "Palm Jumeirah").
2. area: the parent Dubai community (e.g. "Dubai Investments Park" for Ritaj, "Dubai Marina" for Princess Tower); if the query IS an area, repeat its name.
3. kind: "building" for a specific tower/complex, "area" for a district/community.
4. aliases: up to 8 lowercase ways people write or say it — short forms, common spellings, forms including the parent area (e.g. "ritaj dip", "ritaj dubai investments park"), and "${query.toLowerCase()}" itself.
5. areaAliases: up to 5 lowercase ways people write the parent area from (2), including its usual short form (e.g. "dip", "dubai investments park", "dubai investment park").
6. box: a latitude/longitude bounding box that covers the area from (2) (the whole community, not one tower).
If unsure, return your best guess — never return empty aliases.`,
    {
      type: "object",
      properties: {
        name: { type: "string" },
        area: { type: "string" },
        kind: { type: "string", enum: ["building", "area"] },
        aliases: { type: "array", items: { type: "string" } },
        areaAliases: { type: "array", items: { type: "string" } },
        box: {
          type: "object",
          properties: { minLatitude: { type: "number" }, maxLatitude: { type: "number" }, minLongitude: { type: "number" }, maxLongitude: { type: "number" } },
          required: ["minLatitude", "maxLatitude", "minLongitude", "maxLongitude"],
        },
      },
      required: ["name", "area", "kind", "aliases", "areaAliases", "box"],
    },
  );
  const aliases = out.aliases.map((a) => a.trim().toLowerCase()).filter((a) => a.length > 1).slice(0, 8);
  if (!out.name || !aliases.length) return null;
  const b = out.box;
  const span = (x: number, y: number) => y - x > 0.003 && y - x < 0.2;
  // only trust a box that sits inside the Dubai emirate and is community-sized
  const ok = b && b.minLatitude >= 24.6 && b.maxLatitude <= 25.4 && b.minLongitude >= 54.8 && b.maxLongitude <= 55.7 && span(b.minLatitude, b.maxLatitude) && span(b.minLongitude, b.maxLongitude);
  const areaAliases = [...new Set([out.area ?? "", ...(out.areaAliases ?? [])].map((a) => a.trim().toLowerCase()).filter((a) => a.length > 1))].slice(0, 6);
  return { name: out.name, area: out.area || "Dubai", kind: out.kind === "area" ? "area" : "building", aliases, areaAliases, box: ok ? b : undefined };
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
