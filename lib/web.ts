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
  description?: string;
}

interface FirecrawlResponse {
  success?: boolean;
  data?: { web?: SearchResult[] };
}

const DISCUSSION_HOSTS = [
  "reddit.com",
  "quora.com",
  "expatwoman.com",
  "dubaiforums.com",
  "expat.com",
  "internations.org",
];

async function cachedSearch(query: string, cacheOnly: boolean): Promise<FirecrawlResponse> {
  const body = {
    query,
    sources: [{ type: "web" }],
    limit: 5,
    scrapeOptions: { formats: ["markdown"], onlyMainContent: true },
  };
  const hash = createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 16);
  const filename = `${hash}.json`;
  const cacheDirs = cacheOnly || RUNTIME_CACHE === BUNDLED_CACHE
    ? [BUNDLED_CACHE]
    : [BUNDLED_CACHE, RUNTIME_CACHE];
  for (const dir of cacheDirs) {
    try {
      return JSON.parse(await fs.readFile(path.join(dir, filename), "utf8")) as FirecrawlResponse;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  if (cacheOnly) {
    throw new Error(`Missing bundled Firecrawl cache for query: ${query}`);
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

function discussionHost(host: string) {
  return DISCUSSION_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`)) ||
    host.includes("forum");
}

export async function searchWeb(
  place: string,
  options: { cacheOnly?: boolean } = {},
): Promise<WebPost[]> {
  const cacheOnly = options.cacheOnly === true;
  if (!process.env.GEMINI_API_KEY || (!cacheOnly && !process.env.FIRECRAWL_API_KEY)) {
    if (cacheOnly) throw new Error("GEMINI_API_KEY is required to process cached web results");
    return [];
  }
  try {
    const queries = [
      `"${place}" Dubai living reddit`,
      `"${place}" Dubai residents review apartment pros cons`,
    ];
    const responses = await Promise.all(queries.map((query) => cachedSearch(query, cacheOnly)));
    const seen = new Set<string>();
    const pages: { url: string; title: string; text: string; snippet?: boolean }[] = [];
    for (const response of responses) {
      for (const result of response.data?.web ?? []) {
        if (!result.url) continue;
        let url: URL;
        try {
          url = new URL(result.url);
        } catch {
          continue;
        }
        const hostname = url.hostname.toLowerCase();
        if (excludedHost(hostname) || seen.has(result.url)) continue;
        const markdown = result.markdown?.trim();
        const description = result.description?.trim();
        const text = markdown || (discussionHost(hostname) ? description ?? "" : "");
        if (!text) continue;
        const snippet = !markdown;
        seen.add(result.url);
        pages.push({ url: result.url, title: result.title ?? hostname, text, snippet });
      }
    }
    return await extractWebPosts(place, pages);
  } catch (error) {
    if (cacheOnly) throw error;
    return [];
  }
}
