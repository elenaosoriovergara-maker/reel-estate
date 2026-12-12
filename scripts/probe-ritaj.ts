import { config } from "dotenv";
config({ path: ".env.local" });
import { walletBalance } from "../lib/oriane";
import { runPipeline } from "../lib/pipeline";

async function main() {
  console.log("wallet:", await walletBalance());
  const log = (p: { stage: string; found?: number }) => console.log(`   ${p.stage} ${p.found ?? ""}`);
  for (const q of process.argv.slice(2)) {
    console.log(`\n=== ${q} ===`);
    const seen = new Set<string>();
    const b = await runPipeline(
      { slug: `live-${q}`, name: q, area: "Dubai", kind: "building", aliases: [q.toLowerCase()], listingSays: [] },
      { candidates: 40, detailed: 8, seen },
      log,
    );
    console.log(`normal pass: videos=${b.videoCount} tags=${b.tags.filter((t) => t.state !== "none").map((t) => `${t.tagId}:${t.state}`).join(" ")}`);
    if (b.videoCount < 3) {
      const b2 = await runPipeline(
        { slug: `live-${q}`, name: q, area: "Dubai", kind: "building", aliases: [q.toLowerCase()], listingSays: [] },
        { candidates: Number(process.env.CAND ?? 40), detailed: 5, relaxed: true, seen },
        log,
      );
      console.log(`relaxed pass: videos=${b2.videoCount} tags=${b2.tags.filter((t) => t.state !== "none").map((t) => `${t.tagId}:${t.state}`).join(" ")}`);
    }
  }
  console.log("\nwallet after:", await walletBalance());
}
main().catch((e) => { console.error(e); process.exit(1); });
