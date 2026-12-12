import { config } from "dotenv";
config({ path: ".env.local" });
import { searchContents, walletBalance } from "../lib/oriane";

const since = new Date(Date.now() - 2 * 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
const RES = ["my apartment", "my building", "i live", "we live", "living in", "moved to", "my rent", "tenant", "landlord", "pros and cons", "neighbourhood", "neighborhood", "apartment tour", "my flat", "my home", "live here", "lived in"];
const ex = (v: string[]) => ({ includesExactly: { values: v } });
const res = { operator: "or", filters: { caption: ex(RES), transcript: ex(RES) } };
const BOX = { DIP: { minLatitude: 24.95, maxLatitude: 25.015, minLongitude: 55.14, maxLongitude: 55.21 }, DSO: { minLatitude: 25.105, maxLatitude: 25.145, minLongitude: 55.375, maxLongitude: 55.415 } };
const names = (v: string[]) => ({ operator: "or", filters: { caption: ex(v), transcript: ex(v), hashtags: ex(v), locationName: ex(v), onScreenText: ex(v) } });

const PROBES: [string, unknown][] = [
  ["DIP named + resident phrases", { operator: "and", filters: { publishedAt: { after: since } }, queries: [names(["dubai investment park", "dubai investments park"]), res] }],
  ["inside DIP box + resident phrases", { operator: "and", filters: { publishedAt: { after: since }, locationCoordinates: { includes: { values: [BOX.DIP] } } }, queries: [res] }],
  ["Silicon Oasis named + resident phrases", { operator: "and", filters: { publishedAt: { after: since } }, queries: [names(["silicon oasis"]), res] }],
  ["inside Silicon Oasis box + resident phrases", { operator: "and", filters: { publishedAt: { after: since }, locationCoordinates: { includes: { values: [BOX.DSO] } } }, queries: [res] }],
];

async function main() {
  console.log("wallet before", await walletBalance());
  for (const [name, body] of PROBES) {
    try {
      const r = await searchContents(body, { limit: 4, projection: "basic" });
      console.log(`\n## ${name}: total=${r.metadata?.pagination?.totalCount ?? "?"}`);
      for (const c of r.data.results) console.log(`   @${c.profileHandle} | ${c.viewsCount} | ${(c.title || c.caption || "").replace(/\s+/g, " ").slice(0, 150)}`);
    } catch (e) {
      console.log(`\n## ${name}: ERROR ${String(e).slice(0, 300)}`);
    }
  }
  console.log("\nwallet after", await walletBalance());
}
main();
