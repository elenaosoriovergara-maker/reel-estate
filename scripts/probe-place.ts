import { config } from "dotenv";
config({ path: ".env.local" });
import { resolvePlace } from "../lib/llm";

async function main() {
  for (const q of process.argv.slice(2)) {
    const info = await resolvePlace(q).catch((e) => ({ err: String(e).slice(0, 200) }));
    console.log(`\n=== ${q} ===`);
    console.log(JSON.stringify(info, null, 1));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
