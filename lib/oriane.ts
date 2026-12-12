import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";

const BASE = "https://connect.oriane.xyz";
const BUNDLED_CACHE = path.join(process.cwd(), "data", "raw", "cache");
const RUNTIME_CACHE = process.env.VERCEL ? "/tmp/reel-estate/cache" : BUNDLED_CACHE;
const BUNDLED_CONTENT_CACHE = path.join(BUNDLED_CACHE, "content");
const RUNTIME_CONTENT_CACHE = path.join(RUNTIME_CACHE, "content");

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
  const filename = `${hash}.json`;
  try {
    return JSON.parse(await fs.readFile(path.join(BUNDLED_CACHE, filename), "utf8"));
  } catch {}
  if (RUNTIME_CACHE !== BUNDLED_CACHE) {
    try {
      return JSON.parse(await fs.readFile(path.join(RUNTIME_CACHE, filename), "utf8"));
    } catch {}
  }
  const res = await fetch(`${BASE}/rest/contents/search?${qs}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok || !json.data) throw new Error(`Oriane search failed: ${res.status} ${JSON.stringify(json).slice(0, 300)}`);
  console.log(`[oriane] ${opts.projection} x${json.data.results.length} credits=${json.metadata?.creditsConsumed ?? 0}`);
  try {
    await fs.mkdir(RUNTIME_CACHE, { recursive: true });
    await fs.writeFile(path.join(RUNTIME_CACHE, filename), JSON.stringify(json));
  } catch {}
  return json;
}

export async function getContentsByIds(ids: string[], projection: Projection): Promise<OrianeContent[]> {
  const contents = new Map<string, OrianeContent>();
  const missing: string[] = [];
  const cacheDirs = RUNTIME_CONTENT_CACHE === BUNDLED_CONTENT_CACHE
    ? [BUNDLED_CONTENT_CACHE]
    : [BUNDLED_CONTENT_CACHE, RUNTIME_CONTENT_CACHE];

  for (const id of ids) {
    let content: OrianeContent | null = null;
    for (const dir of cacheDirs) {
      try {
        const cached = JSON.parse(await fs.readFile(path.join(dir, `${projection}-${encodeURIComponent(id)}.json`), "utf8"));
        if (cached.id === id) {
          content = cached as OrianeContent;
          break;
        }
      } catch {}
    }
    if (content) contents.set(id, content);
    else missing.push(id);
  }

  if (missing.length) {
    const response = await searchContents(
      { operator: "and", filters: { id: { includes: missing } } },
      { limit: missing.length, projection },
    );
    try {
      await fs.mkdir(RUNTIME_CONTENT_CACHE, { recursive: true });
    } catch {}
    for (const content of response.data.results) {
      if (!missing.includes(content.id)) continue;
      contents.set(content.id, content);
      try {
        await fs.writeFile(
          path.join(RUNTIME_CONTENT_CACHE, `${projection}-${encodeURIComponent(content.id)}.json`),
          JSON.stringify(content),
        );
      } catch {}
    }
  }

  return ids.flatMap((id) => {
    const content = contents.get(id);
    return content ? [content] : [];
  });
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
