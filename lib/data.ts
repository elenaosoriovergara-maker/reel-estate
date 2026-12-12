import { promises as fs } from "fs";
import path from "path";
import type { Building } from "./types";

const DIR = path.join(process.cwd(), "data", "buildings");

export async function allBuildings(): Promise<Building[]> {
  const files = (await fs.readdir(DIR)).filter((f) => f.endsWith(".json"));
  const list = await Promise.all(files.map(async (f) => JSON.parse(await fs.readFile(path.join(DIR, f), "utf8")) as Building));
  return list.filter((b) => b.videoCount > 0).sort((a, b) => b.videoCount - a.videoCount);
}

export async function getBuilding(slug: string): Promise<Building | null> {
  try {
    return JSON.parse(await fs.readFile(path.join(DIR, `${slug.replace(/[^a-z0-9-]/g, "")}.json`), "utf8"));
  } catch {
    return null;
  }
}

export async function saveBuilding(b: Building) {
  await fs.writeFile(path.join(DIR, `${b.slug}.json`), JSON.stringify(b, null, 1));
}
