"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Camera, Music2, Play, PlaySquare } from "lucide-react";
import type { Platform } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/format";

const PLATFORM_STYLE = {
  instagram: { Icon: Camera, gradient: "bg-gradient-to-br from-purple-800 via-pink-600 to-amber-400" },
  tiktok: { Icon: Music2, gradient: "bg-gradient-to-br from-slate-950 via-cyan-800 to-pink-600" },
  youtube: { Icon: PlaySquare, gradient: "bg-gradient-to-br from-red-700 via-red-600 to-slate-950" },
} satisfies Record<Platform, { Icon: typeof Camera; gradient: string }>;

export function Thumb({
  src,
  platform,
  className,
  loading = "lazy",
  showControls = false,
  children,
}: {
  src: string | null;
  platform: Platform;
  className: string;
  loading?: "eager" | "lazy";
  showControls?: boolean;
  children?: ReactNode;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === src;
  const { Icon: PlatformIcon, gradient } = PLATFORM_STYLE[platform];
  const label = PLATFORM_LABEL[platform];

  useEffect(() => {
    const image = imageRef.current;
    if (src && image?.complete && image.naturalWidth === 0) setFailedSrc(src);
  }, [src]);

  return (
    <div className={className}>
      {failed ? (
        <div role="img" aria-label={`${label} thumbnail unavailable`} className={`absolute inset-0 grid place-items-center text-white ${gradient}`}>
          <span className="absolute right-1 top-1 inline-flex items-center gap-1 rounded-full bg-black/30 px-1.5 py-1 text-[9px] font-semibold sm:right-1.5 sm:top-1.5 sm:gap-1.5 sm:px-2 sm:text-[10px]">
            <PlatformIcon size={13} aria-hidden="true" /> {label}
          </span>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-black/40">
            <Play size={16} fill="currentColor" aria-hidden="true" />
          </span>
        </div>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imageRef}
            src={src ?? undefined}
            alt=""
            loading={loading}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
            onError={() => {
              if (src) setFailedSrc(src);
            }}
          />
          {showControls && (
            <>
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white"><Play size={16} fill="currentColor" /></span>
              </span>
              <span className="absolute left-1.5 top-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">{label}</span>
            </>
          )}
        </>
      )}
      {children}
    </div>
  );
}
