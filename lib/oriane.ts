import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";

const BASE = "https://connect.oriane.xyz";
const CACHE_DIR = path.join(process.cwd(), "data", "raw", "cache");

export type Projection = "basic" | "default" | "full";

export interface OrianeMedia {
  type: string;
  duration: number | null;
  caption: string | null;
  onScreenText?: string | null;
  transcript?: string | null;
  tags?: string[] | null;
}

export interface OrianeContent {
  id: string;
  platform: "tiktok" | "instagram" | "youtube";
  platformId: string;
  platformType: string | null;
  format: string | null;
  profileHandle: string;
  profileDisplayName: string | null;
  title: string | null;
  caption: string | null;
  thumbnailMediaUrl: string | null;
  publishedAt: string;
  viewsCount: number | null;
  likesCount: number | null;
  commentsCount: number | null;
  hashtags: string[] | null;
  locationName?: string | null;
  locationCity?: string | null;
  media: OrianeMedia[] | null;
}

export interface SearchResponse {
  data: { results: OrianeContent[] };
  metadata: { creditsConsumed?: number; pagination?: { totalCount: number } };
}

function key(): string {
  const k = process.env.ORIANE_API_KEY;
  if (!k) throw new Error("ORIANE_API_KEY is not set");
  return k;
}

export async function searchContents(
  body: unknown,
  opts: { limit: number; projection: Projection; sort?: string },
): Promise<SearchResponse> {
  const qs = new URLSearchParams({
    limit: String(opts.limit),
    projection: opts.projection,
    sort: opts.sort ?? "viewsCount",
  });
  const hash = createHash("sha1").update(qs.toString() + JSON.stringify(body)).digest("hex").slice(0, 16);
  const file = path.join(CACHE_DIR, `${hash}.json`);
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch {}
  const res = await fetch(`${BASE}/rest/contents/search?${qs}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok || !json.data) throw new Error(`Oriane search failed: ${res.status} ${JSON.stringify(json).slice(0, 300)}`);
  console.log(`[oriane] ${opts.projection} x${json.data.results.length} credits=${json.metadata?.creditsConsumed ?? 0}`);
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(file, JSON.stringify(json));
  } catch {}
  return json;
}

const assets = new Map<string, string | null>();

export async function textAsset(text: string): Promise<string | null> {
  if (assets.has(text)) return assets.get(text)!;
  const file = path.join(CACHE_DIR, `asset-${createHash("sha1").update(key().slice(-8) + text).digest("hex").slice(0, 16)}.json`);
  let id: string | null = null;
  try {
    id = JSON.parse(await fs.readFile(file, "utf8")).id;
  } catch {
    try {
      const res = await fetch(`${BASE}/rest/assets`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ type: "text", text }),
      });
      id = (await res.json())?.data?.id ?? null;
      if (id) {
        await fs.mkdir(CACHE_DIR, { recursive: true });
        await fs.writeFile(file, JSON.stringify({ id }));
      }
    } catch {}
  }
  assets.set(text, id);
  return id;
}

export async function walletBalance(): Promise<number | null> {
  try {
    const res = await fetch(`${BASE}/rest/wallet`, { headers: { Authorization: `Bearer ${key()}` } });
    const j = await res.json();
    return j.data.allowanceBalance + (j.data.extraBalance ?? 0);
  } catch {
    return null;
  }
}

export function postUrl(c: Pick<OrianeContent, "platform" | "platformId" | "platformType" | "profileHandle">): string {
  if (c.platform === "tiktok") return `https://www.tiktok.com/@${c.profileHandle}/video/${c.platformId}`;
  if (c.platform === "instagram") return `https://www.instagram.com/${c.platformType === "reel" ? "reel" : "p"}/${c.platformId}/`;
  if (c.platformType === "short") return `https://www.youtube.com/shorts/${c.platformId}`;
  return `https://www.youtube.com/watch?v=${c.platformId}`;
}
