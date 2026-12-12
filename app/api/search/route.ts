import { runPipeline, slugify, type Target } from "@/lib/pipeline";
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

function seededFor(names: string[]) {
  const set = new Set(names.map((n) => n.toLowerCase()));
  return TARGETS.find((t) => set.has(t.name.toLowerCase()) || set.has(t.area.toLowerCase()) || t.aliases.some((a) => set.has(a)));
}

// short forms like "dip" or "dso" match unrelated captions, so search by them only when nothing longer exists
function searchable(aliases: string[]) {
  const long = aliases.filter((a) => a.length > 3);
  return long.length ? long : aliases;
}

async function stored(slug: string): Promise<Building | null> {
  const mem = results.get(slug);
  return mem && Date.now() - mem.at < 24 * HOUR ? mem.b : getBuilding(slug);
}

async function keep(b: Building) {
  results.set(b.slug, { b, at: Date.now() });
  try { await saveBuilding(b); } catch {}
}

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      const done = (building: Building) => { send({ type: "done", building }); controller.close(); };
      if (q.length < 2) {
        send({ type: "error", message: "Type at least 2 characters." });
        return controller.close();
      }
      try {
        const lq = q.toLowerCase();
        const known = seededFor([lq]);
        const seeded = known && (await getBuilding(known.slug));
        if (seeded) return done(seeded);
        const info = hasLLM() ? await resolvePlace(q).catch(() => null) : null;
        const target: Target = {
          slug: `live-${slugify(info?.name ?? q)}`,
          name: info?.name ?? q.replace(/\b\w/g, (c) => c.toUpperCase()),
          area: info?.area ?? "Dubai",
          kind: info?.kind ?? "building",
          aliases: searchable([...new Set([lq, ...(info ? [info.name.toLowerCase(), ...info.aliases] : [])])]),
          listingSays: ["pool", "gym", "parking_resident"],
          box: info?.kind === "area" ? info.box : undefined,
        };
        const resolved = info && seededFor([info.name]);
        const cached = (resolved && (await getBuilding(resolved.slug))) || (await stored(target.slug));
        if (cached) return done(cached);
        if (!allow((req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown")) {
          send({ type: "error", message: "Too many new searches right now. Try again later, or browse the popular areas." });
          return controller.close();
        }
        const seen = new Set<string>();
        const wide = target.kind === "area";
        let b = await runPipeline(target, { candidates: wide ? 40 : 30, detailed: wide ? 8 : 5, seen }, (p) => send({ type: "progress", ...p }));
        // nothing on the building itself: fall back to what residents show about the area it is in
        if (b.videoCount < 3 && info && target.kind === "building" && info.areaAliases.length && info.area.toLowerCase() !== info.name.toLowerCase()) {
          send({ type: "progress", stage: "Checking the area" });
          const areaSeed = seededFor([info.area, ...info.areaAliases]);
          const areaSlug = areaSeed?.slug ?? `live-${slugify(info.area)}`;
          let area = (areaSeed && (await getBuilding(areaSeed.slug))) || (await stored(areaSlug));
          if (!area) {
            area = await runPipeline(
              { slug: areaSlug, name: info.area, area: info.area, kind: "area", aliases: searchable(info.areaAliases), listingSays: target.listingSays, box: info.box },
              { candidates: 40, detailed: 8, seen },
              (p) => send({ type: "progress", stage: "Checking the area", found: p.found }),
            );
            await keep(area);
          }
          if (area.videoCount > b.videoCount) {
            b = { ...area, slug: target.slug, note: `No resident videos mention ${target.name} itself yet. Showing ${area.name}, the area it is in.` };
          }
        }
        await keep(b);
        done(b);
      } catch (e) {
        console.error(e);
        send({ type: "error", message: "Search failed. Please try again." });
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
