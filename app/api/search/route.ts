import { runPipeline, slugify } from "@/lib/pipeline";
import { getBuilding, saveBuilding } from "@/lib/data";
import { TARGETS } from "@/data/targets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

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
        if (seeded) {
          send({ type: "done", building: seeded });
          return controller.close();
        }
        const cached = await getBuilding(slug);
        if (cached) {
          send({ type: "done", building: cached });
          return controller.close();
        }
        const b = await runPipeline(
          { slug, name: q.replace(/\b\w/g, (c) => c.toUpperCase()), area: "Dubai", kind: "building", aliases: [q.toLowerCase()], listingSays: ["pool", "gym", "parking_resident"] },
          { candidates: 40, detailed: 8 },
          (p) => send({ type: "progress", ...p }),
        );
        try { await saveBuilding(b); } catch {}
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
