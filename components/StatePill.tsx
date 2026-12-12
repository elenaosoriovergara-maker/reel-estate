import type { TagState } from "@/lib/types";

export const STATE_META: Record<TagState, { label: string; cls: string; dot: string }> = {
  good: { label: "Residents happy", cls: "bg-good-bg text-good border-good/30", dot: "bg-good" },
  watch: { label: "Watch out", cls: "bg-watch-bg text-watch border-watch/30", dot: "bg-watch" },
  mixed: { label: "Mixed", cls: "bg-mixed-bg text-mixed border-mixed/30", dot: "bg-mixed" },
  once: { label: "Mentioned once", cls: "bg-surface text-ink border-line border-dashed", dot: "bg-muted" },
  none: { label: "No data", cls: "bg-none-bg text-none border-line", dot: "bg-none" },
};

export function StatePill({ state }: { state: TagState }) {
  const m = STATE_META[state];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${m.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}
