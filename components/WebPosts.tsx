import { ExternalLink } from "lucide-react";
import { TAG_BY_ID } from "@/lib/tags";
import type { WebPost } from "@/lib/types";

const SENTIMENT_STYLES = {
  good: "border-good/20 bg-good-bg text-good",
  problem: "border-watch/20 bg-watch-bg text-watch",
  neutral: "border-line bg-none-bg text-muted",
};

export function WebPosts({ posts }: { posts: WebPost[] }) {
  if (!posts.length) return null;
  return (
    <section className="mt-8" aria-labelledby="web-posts-title">
      <h2 id="web-posts-title" className="font-display text-lg font-semibold">Residents wrote online</h2>
      <p className="mt-1 text-sm text-muted">From public web posts. Not counted in the video ratings.</p>
      <div className="mt-3 space-y-3">
        {posts.map((post, index) => (
          <article key={`${post.url}-${index}`} className={`rounded-[20px] border p-4 shadow-sm ${SENTIMENT_STYLES[post.sentiment]}`}>
            <blockquote className="text-sm leading-6">“{post.quote}”</blockquote>
            <p className="mt-2 text-xs opacity-80">
              {[post.site, post.date, post.fromSnippet ? "search snippet" : null].filter(Boolean).join(" · ")}
            </p>
            {post.tagIds.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {post.tagIds.map((tagId) => {
                  const tag = TAG_BY_ID[tagId];
                  return tag ? <span key={tagId} className="rounded-full bg-surface/80 px-2 py-1 text-[11px]">{tag.label}</span> : null;
                })}
              </div>
            )}
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold underline-offset-2 hover:underline"
            >
              Read on {post.site} <ExternalLink size={14} aria-hidden="true" />
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
