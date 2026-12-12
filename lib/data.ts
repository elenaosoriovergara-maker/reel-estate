import { promises as fs } from "fs";
import path from "path";
import type { Building } from "./types";

const DIR = path.join(process.cwd(), "data", "buildings");
const CACHE_DIR = path.join("/tmp", "reel-estate", "buildings");

export async function allBuildings(): Promise<Building[]> {
  const files = (await fs.readdir(DIR)).filter((f) => f.endsWith(".json"));
  const list = await Promise.all(files.map(async (f) => JSON.parse(await fs.readFile(path.join(DIR, f), "utf8")) as Building));
  return list.sort((a, b) => b.videoCount - a.videoCount);
}

export async function getBuilding(slug: string): Promise<Building | null> {
  const fileName = `${slug.replace(/[^a-z0-9-]/g, "")}.json`;
  try {
    return JSON.parse(await fs.readFile(path.join(DIR, fileName), "utf8"));
  } catch {}
  try {
    return JSON.parse(await fs.readFile(path.join(CACHE_DIR, fileName), "utf8"));
  } catch {
    return null;
  }
}

export async function saveBuilding(b: Building) {
  const target = process.env.VERCEL ? CACHE_DIR : DIR;
  try {
    await fs.mkdir(target, { recursive: true });
    await fs.writeFile(path.join(target, `${b.slug}.json`), JSON.stringify(b, null, 1));
  } catch {}
}
