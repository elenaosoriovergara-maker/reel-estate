import { runPipeline, slugify } from "@/lib/pipeline";
import { getBuilding, saveBuilding } from "@/lib/data";
import { TARGETS } from "@/data/targets";
import { searchWeb } from "@/lib/web";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      if (q.length < 2) {
        send({ type: "error", message: "Type at least 2 characters." });
        return controller.close();
      }
      const slug = `live-${slugify(q)}`;
      try {
        const lq = q.toLowerCase();
        const known = TARGETS.find((t) => t.aliases.includes(lq) || t.name.toLowerCase() === lq || t.area.toLowerCase() === lq);
        const seeded = known && (await getBuilding(known.slug));
        if (seeded && Array.isArray(seeded.webPosts)) {
          send({ type: "done", building: seeded });
          return controller.close();
        }
        const cached = await getBuilding(slug);
        if (cached && Array.isArray(cached.webPosts)) {
          send({ type: "done", building: cached });
          return controller.close();
        }
        const displayName = /^[A-Za-z]{1,4}$/.test(q) ? q.toUpperCase() : q.replace(/\b\w/g, (c) => c.toUpperCase());
        const target = { slug, name: displayName, area: "Dubai", kind: "building" as const, aliases: [lq], listingSays: ["pool", "gym", "parking_resident"] };
        const webPostsPromise = searchWeb(target.name);
        let b = await runPipeline(
          target,
          { candidates: 40, detailed: 8 },
          (p) => send({ type: "progress", ...p }),
        );
        if (b.videoCount === 0) {
          const firstPass = b;
          send({ type: "progress", stage: "Trying resident-only search" });
          const retry = await runPipeline(
            target,
            { candidates: 40, detailed: 8, strict: true },
            (p) => send({ type: "progress", ...p }),
          );
          if (retry.videoCount > 0) b = retry;
          b.searchStats = {
            checked: (firstPass.searchStats?.checked ?? 0) + (retry.searchStats?.checked ?? 0),
            adsOrAgents: (firstPass.searchStats?.adsOrAgents ?? 0) + (retry.searchStats?.adsOrAgents ?? 0),
            unrelated: (firstPass.searchStats?.unrelated ?? 0) + (retry.searchStats?.unrelated ?? 0),
            residentRetry: true,
          };
        }
        send({ type: "progress", stage: "Reading web posts" });
        b.webPosts = await webPostsPromise;
        await saveBuilding(b);
        send({ type: "done", building: b });
      } catch (e) {
        console.error(e);
        send({ type: "error", message: "Search failed. Please try again." });
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
