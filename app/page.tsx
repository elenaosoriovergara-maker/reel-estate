import { allBuildings } from "@/lib/data";
import { Home, type CardData } from "@/components/Home";

export const dynamic = "force-dynamic";

export default async function Page() {
  const list = await allBuildings();
  const cards: CardData[] = list.map((b) => ({
    slug: b.slug, name: b.name, area: b.area, kind: b.kind, videoCount: b.videoCount, coverThumbnail: b.coverThumbnail,
    coverPlatform: b.coverThumbnail ? b.videos.find((video) => video.thumbnailUrl === b.coverThumbnail)?.platform ?? null : null, lowData: b.lowData,
    tags: b.tags.map((t) => ({ tagId: t.tagId, state: t.state, videoCount: t.videoCount })),
  }));
  return <Home cards={cards} />;
}
