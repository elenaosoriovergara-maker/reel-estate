import { mergeBuildings, runPipeline, slugify, type Target } from "@/lib/pipeline";
import { getBuilding, saveBuilding } from "@/lib/data";
import { hasLLM, resolvePlace } from "@/lib/llm";
import { TARGETS } from "@/data/targets";
import type { Building } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const HOUR = 3600 * 1000;
const PER_IP = 5;
const PER_DAY = 60;
const results = new Map<string, { b: Building; at: number }>();
const hits = new Map<string, number[]>();
let day = { start: Date.now(), n: 0 };

function allow(ip: string): boolean {
  const now = Date.now();
  if (now - day.start > 24 * HOUR) day = { start: now, n: 0 };
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < HOUR);
  if (recent.length >= PER_IP || day.n >= PER_DAY) return false;
  hits.set(ip, [...recent, now]);
  day.n++;
  return true;
}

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
      try {
        const lq = q.toLowerCase();
        const known = TARGETS.find((t) => t.aliases.includes(lq) || t.name.toLowerCase() === lq || t.area.toLowerCase() === lq);
        const seeded = known && (await getBuilding(known.slug));
        if (seeded) {
          send({ type: "done", building: seeded });
          return controller.close();
        }
        let target: Target = {
          slug: `live-${slugify(q)}`,
          name: q.replace(/\b\w/g, (c) => c.toUpperCase()),
          area: "Dubai",
          kind: "building",
          aliases: [lq],
          listingSays: ["pool", "gym", "parking_resident"],
        };
        if (hasLLM()) {
          const info = await resolvePlace(q).catch(() => null);
          if (info) {
            target = {
              slug: `live-${slugify(info.name)}`,
              name: info.name,
              area: info.area,
              kind: info.kind,
              aliases: [...new Set([lq, info.name.toLowerCase(), ...info.aliases])],
              listingSays: target.listingSays,
            };
          }
        }
        const mem = results.get(target.slug);
        const cached = mem && Date.now() - mem.at < 24 * HOUR ? mem.b : await getBuilding(target.slug);
        if (cached) {
          send({ type: "done", building: cached });
          return controller.close();
        }
        if (!allow((req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown")) {
          send({ type: "error", message: "Too many new searches right now. Try again later, or browse the popular areas." });
          return controller.close();
        }
        const seen = new Set<string>();
        let b = await runPipeline(target, { candidates: 40, detailed: 8, seen }, (p) => send({ type: "progress", ...p }));
        if (b.videoCount < 3) {
          const widen = (p: { stage: string; found?: number }) => send({ type: "progress", stage: "Widening search", found: p.found });
          const b2 = await runPipeline(target, { candidates: 40, detailed: 5, relaxed: true, seen }, widen);
          b = mergeBuildings(b, b2);
        }
        results.set(target.slug, { b, at: Date.now() });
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
