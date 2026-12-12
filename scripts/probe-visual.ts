import { config } from "dotenv";
config({ path: ".env.local" });
import { searchContents, walletBalance } from "../lib/oriane";

const since = new Date(Date.now() - 2 * 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
const DIP = { minLatitude: 24.93, maxLatitude: 25.02, minLongitude: 55.12, maxLongitude: 55.23 };
const assetId = "ast_2gZeVhSxIk07QRrTgGlPg3GgNTHE";
const vis = { visualSimilarity: { includes: { values: [{ assetId }] } } };

async function run(name: string, filters: Record<string, unknown>, limit: number) {
  try {
    const r = await searchContents({ operator: "and", filters }, { limit, projection: "basic", sort: "visualSimilarity" });
    console.log(`\n## ${name}: total=${r.metadata?.pagination?.totalCount}`);
    for (const c of r.data.results) console.log(`  @${c.profileHandle} | ${c.viewsCount} | ${(c.title || c.caption || "").replace(/\s+/g, " ").slice(0, 170)}`);
  } catch (e) {
    console.log(`\n## ${name}: ERR ${String(e).slice(0, 400)}`);
  }
}

async function main() {
  console.log("wallet before", await walletBalance());
  await run("visual + UAE", { publishedAt: { after: since }, locationCountryCode: { includes: ["AE"] }, ...vis }, 4);
  await run("DIP box + hasMediaFrames (count only)", { publishedAt: { after: since }, locationCoordinates: { includes: { values: [DIP] } }, hasMediaFrames: true }, 1);
  await run("visual + caption 'dubai investment park'", { publishedAt: { after: since }, caption: { includesExactly: { values: ["dubai investment park", "dubai investments park", "dip"] } }, ...vis }, 4);
  console.log("\nwallet after", await walletBalance());
}
main();
