import { Suspense } from "react";
import { LiveSearch } from "@/components/LiveSearch";
import type { CardData } from "@/components/Home";
import { allBuildings } from "@/lib/data";

export default async function Page() {
  const buildings = await allBuildings();
  const nearby: CardData[] = buildings
    .filter((b) => b.kind === "area")
    .sort((a, b) => b.videoCount - a.videoCount)
    .slice(0, 4)
    .map((b) => ({
      slug: b.slug,
      name: b.name,
      area: b.area,
      kind: b.kind,
      videoCount: b.videoCount,
      coverThumbnail: b.coverThumbnail,
      coverPlatform: b.coverThumbnail ? b.videos.find((video) => video.thumbnailUrl === b.coverThumbnail)?.platform ?? null : null,
      lowData: b.lowData,
      tags: b.tags.map((tag) => ({ tagId: tag.tagId, state: tag.state, videoCount: tag.videoCount })),
    }));
  return <Suspense><LiveSearch nearby={nearby} /></Suspense>;
}
