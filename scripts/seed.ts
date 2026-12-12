import { config } from "dotenv";
config({ path: ".env.local" });
import { promises as fs } from "fs";
import path from "path";
import { runPipeline, mergeBuildings, type Target } from "../lib/pipeline";
import { walletBalance } from "../lib/oriane";
import { TARGETS } from "../data/targets";

async function main() {
  const only = process.argv.slice(2);
  console.log("wallet before", await walletBalance());
  const outDir = path.join(process.cwd(), "data", "buildings");
  await fs.mkdir(outDir, { recursive: true });
  for (const t of TARGETS.filter((x: Target) => !only.length || only.includes(x.slug))) {
    const log = (p: { stage: string; found?: number }) => console.log(`  ${t.slug}: ${p.stage} ${p.found ?? ""}`);
    let b = await runPipeline(t, { candidates: 60, detailed: 15, strict: true }, log);
    if (process.env.BROAD) b = mergeBuildings(b, await runPipeline(t, { candidates: 60, detailed: 10, relaxed: true }, log));
    await fs.writeFile(path.join(outDir, `${t.slug}.json`), JSON.stringify(b, null, 1));
    const st = b.tags.filter((x) => x.state !== "none").map((x) => `${x.tagId}:${x.state}(${x.goodCount}/${x.problemCount})`);
    console.log(`${t.slug}: videos=${b.videoCount} tags=${st.join(" ")}`);
  }
  console.log("wallet after", await walletBalance());
}
main().catch((e) => { console.error(e); process.exit(1); });
