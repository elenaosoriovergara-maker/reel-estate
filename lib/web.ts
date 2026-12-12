import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { extractWebPosts } from "./llm";
import type { WebPost } from "./types";

const ENDPOINT = "https://api.firecrawl.dev/v2/search";
const BUNDLED_CACHE = path.join(process.cwd(), "data", "raw", "cache", "web");
const RUNTIME_CACHE = process.env.VERCEL ? "/tmp/reel-estate/cache/web" : BUNDLED_CACHE;
const EXCLUDED_HOSTS = [
  "bayut",
  "propertyfinder",
  "dubizzle",
  "houza",
  "betterhomes",
  "allsoppandallsopp",
  "hausandhaus",
  "fampropertiesgroup",
  "drivenproperties",
  "airbnb",
  "booking.com",
  "tripadvisor",
  "expedia",
  "agoda",
  "tiktok",
  "instagram",
  "youtube",
  "facebook",
];

interface SearchResult {
  url?: string;
  title?: string;
  markdown?: string;
}

interface FirecrawlResponse {
  success?: boolean;
  data?: { web?: SearchResult[] };
}

async function cachedSearch(query: string): Promise<FirecrawlResponse> {
  const body = {
    query,
    sources: [{ type: "web" }],
    limit: 5,
    scrapeOptions: { formats: ["markdown"], onlyMainContent: true },
  };
  const hash = createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 16);
  const filename = `${hash}.json`;
  const cacheDirs = RUNTIME_CACHE === BUNDLED_CACHE ? [BUNDLED_CACHE] : [BUNDLED_CACHE, RUNTIME_CACHE];
  for (const dir of cacheDirs) {
    try {
      return JSON.parse(await fs.readFile(path.join(dir, filename), "utf8")) as FirecrawlResponse;
    } catch {}
  }

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`Firecrawl search failed: ${response.status}`);
  const result = await response.json() as FirecrawlResponse;
  if (!result.success) throw new Error("Firecrawl search returned an unsuccessful response");
  try {
    await fs.mkdir(RUNTIME_CACHE, { recursive: true });
    await fs.writeFile(path.join(RUNTIME_CACHE, filename), JSON.stringify(result));
  } catch {}
  return result;
}

function excludedHost(host: string) {
  return EXCLUDED_HOSTS.some((domain) =>
    host === domain || host.endsWith(`.${domain}`) || host.startsWith(`${domain}.`) || host.includes(`.${domain}.`),
  );
}

export async function searchWeb(place: string): Promise<WebPost[]> {
  if (!process.env.FIRECRAWL_API_KEY || !process.env.GEMINI_API_KEY) return [];
  try {
    const queries = [
      `"${place}" Dubai living reddit`,
      `"${place}" Dubai residents review apartment pros cons`,
    ];
    const responses = await Promise.all(queries.map(cachedSearch));
    const seen = new Set<string>();
    const pages: { url: string; title: string; markdown: string }[] = [];
    for (const response of responses) {
      for (const result of response.data?.web ?? []) {
        if (!result.url || !result.markdown) continue;
        let url: URL;
        try {
          url = new URL(result.url);
        } catch {
          continue;
        }
        const hostname = url.hostname.toLowerCase();
        if (excludedHost(hostname) || seen.has(result.url)) continue;
        seen.add(result.url);
        pages.push({ url: result.url, title: result.title ?? hostname, markdown: result.markdown });
      }
    }
    return await extractWebPosts(place, pages);
  } catch {
    return [];
  }
}
