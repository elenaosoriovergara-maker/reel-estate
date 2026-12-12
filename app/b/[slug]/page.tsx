import { notFound } from "next/navigation";
import { getBuilding } from "@/lib/data";
import { BuildingView } from "@/components/BuildingView";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await getBuilding(slug);
  if (!b) notFound();
  return <BuildingView b={b} />;
}
