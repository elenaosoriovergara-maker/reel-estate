import { config } from "dotenv";
import { promises as fs } from "fs";
import path from "path";

const BUILDINGS_DIR = path.join(process.cwd(), "data", "buildings");

async function main() {
  config({ path: path.join(process.cwd(), ".env.local") });
  const { searchWeb } = await import("../lib/web");
  const files = (await fs.readdir(BUILDINGS_DIR)).filter((file) => file.endsWith(".json")).sort();
  for (const file of files) {
    const filePath = path.join(BUILDINGS_DIR, file);
    const building = JSON.parse(await fs.readFile(filePath, "utf8"));
    building.webPosts = await searchWeb(building.name);
    await fs.writeFile(filePath, JSON.stringify(building, null, 1));
    console.log(`${building.name}: ${building.webPosts.length} web posts`);
  }
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
