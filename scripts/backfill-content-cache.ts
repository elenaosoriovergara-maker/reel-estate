import { promises as fs } from "fs";
import path from "path";

const CACHE_DIR = path.join(process.cwd(), "data", "raw", "cache");
const CONTENT_DIR = path.join(CACHE_DIR, "content");

type CacheResult = Record<string, unknown> & { id?: string };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasDetailedFields(result: CacheResult) {
  if (["transcript", "onScreenText", "tags"].some((key) => key in result)) return true;
  return Array.isArray(result.media) && result.media.some(
    (item) => isObject(item) && ["transcript", "onScreenText", "tags"].some((key) => key in item),
  );
}

async function main() {
  const files = (await fs.readdir(CACHE_DIR)).filter((file) => file.endsWith(".json")).sort();
  const contents = new Map<string, CacheResult>();
  for (const file of files) {
    try {
      const response = JSON.parse(await fs.readFile(path.join(CACHE_DIR, file), "utf8"));
      const results = response?.data?.results;
      if (!Array.isArray(results) || !results.some((result) => isObject(result) && hasDetailedFields(result))) continue;
      for (const result of results) {
        if (isObject(result) && typeof result.id === "string" && result.id) {
          contents.set(result.id, result as CacheResult);
        }
      }
    } catch {}
  }

  await fs.mkdir(CONTENT_DIR, { recursive: true });
  for (const [id, content] of contents) {
    await fs.writeFile(path.join(CONTENT_DIR, `default-${encodeURIComponent(id)}.json`), JSON.stringify(content));
  }
  console.log(`Backfilled ${contents.size} per-content cache files`);
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
