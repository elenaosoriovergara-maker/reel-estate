import type { Photo } from "@/lib/photos";
import { Skyline, hashSeed } from "./Skyline";

/** Area photo filling its parent, with the drawn skyline as fallback when there is no photo. */
export function AreaImage({ photo, seed, eager = false, className = "" }: { photo: Photo | null; seed: string; eager?: boolean; className?: string }) {
  if (!photo) return <Skyline seed={hashSeed(seed)} className={`h-full w-full ${className}`} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photo.src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" className={`h-full w-full object-cover ${className}`} />
  );
}

export function PhotoCredit({ photo, className = "" }: { photo: Photo | null; className?: string }) {
  if (!photo) return null;
  return (
    <a href={photo.page} target="_blank" rel="noopener noreferrer" className={`text-[10px] leading-tight underline-offset-2 hover:underline ${className}`}>
      Photo: {photo.author}, {photo.license}
    </a>
  );
}
