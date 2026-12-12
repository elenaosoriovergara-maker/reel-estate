import { ExternalLink } from "lucide-react";
import type { Video } from "@/lib/types";
import { fmtDate, fmtViews, PLATFORM_LABEL } from "@/lib/format";
import { Thumb } from "./Thumb";

export function VideoThumb({ v, className = "", showViews = false }: { v: Video; className?: string; showViews?: boolean }) {
  return (
    <Thumb src={v.thumbnailUrl} platform={v.platform} showControls className={`relative overflow-hidden rounded-xl bg-none-bg ${className}`}>
      {showViews && <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-white">{fmtViews(v.views)} views</span>}
    </Thumb>
  );
}

export function VideoMeta({ v }: { v: Video }) {
  return (
    <p className="text-xs text-muted">
      <span className="font-medium text-ink">@{v.creatorHandle}</span> · {PLATFORM_LABEL[v.platform]} · {fmtViews(v.views)} views · {fmtDate(v.publishedAt)}
    </p>
  );
}

export function VideoRailCard({ v }: { v: Video }) {
  return (
    <a href={v.url} target="_blank" rel="noopener noreferrer" className="group block w-36 shrink-0" aria-label={`Open video by @${v.creatorHandle} on ${PLATFORM_LABEL[v.platform]}`}>
      <VideoThumb v={v} className="aspect-[9/14] w-36" />
      <p className="mt-1.5 truncate text-xs font-medium">@{v.creatorHandle}</p>
      <p className="flex items-center gap-1 text-[11px] text-muted">
        {fmtViews(v.views)} · {fmtDate(v.publishedAt)} <ExternalLink size={10} />
      </p>
      {v.speakerType !== "resident" && <p className="text-[10px] uppercase tracking-wide text-muted">{v.speakerType}</p>}
    </a>
  );
}
