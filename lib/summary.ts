import { TAG_BY_ID } from "./tags";
import type { Building } from "./types";

function labelList(labels: string[]): string {
  if (labels.length < 2) return labels[0] ?? "";
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, and ${labels.at(-1)}`;
}

export function summarize(b: Building): string[] {
  const good = b.tags.filter((tag) => tag.state === "good").slice(0, 3).map((tag) => TAG_BY_ID[tag.tagId].label);
  const watch = b.tags.filter((tag) => tag.state === "watch").slice(0, 3).map((tag) => TAG_BY_ID[tag.tagId].label);
  const mixed = b.tags.filter((tag) => tag.state === "mixed").slice(0, 2).map((tag) => TAG_BY_ID[tag.tagId].label);

  if (good.length || watch.length || mixed.length) {
    return [
      ...(good.length ? [`Residents praise ${labelList(good)}.`] : []),
      ...(watch.length ? [`Watch out for ${labelList(watch)}.`] : []),
      ...(mixed.length ? [`Opinions split on ${labelList(mixed)}.`] : []),
    ];
  }

  const once = b.tags.filter((tag) => tag.state === "once").slice(0, 3).map((tag) => TAG_BY_ID[tag.tagId].label);
  if (once.length) return [`Early signals only: ${labelList(once)} came up in single videos.`];
  return ["No resident videos yet."];
}
