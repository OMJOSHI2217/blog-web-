import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import type { PostWithAuthor } from "@/lib/queries";

export function PostCard({ post }: { post: PostWithAuthor }) {
  const author = post.profiles?.display_name || post.profiles?.username || "anonymous";
  return (
    <article className="group grid grid-cols-1 md:grid-cols-[1fr_auto] gap-8 py-10 border-b border-border last:border-0">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">
          {format(new Date(post.created_at), "MMM d, yyyy")} · {author}
        </div>
        <Link
          to="/posts/$slug"
          params={{ slug: post.slug }}
          className="block"
        >
          <h2 className="font-serif text-3xl md:text-4xl leading-tight mb-3 group-hover:text-accent transition-colors">
            {post.title}
          </h2>
          <p className="text-muted-foreground max-w-prose leading-relaxed">
            {post.excerpt || post.body.slice(0, 180) + (post.body.length > 180 ? "…" : "")}
          </p>
        </Link>
      </div>
      {post.cover_url && (
        <Link
          to="/posts/$slug"
          params={{ slug: post.slug }}
          className="block md:w-48 aspect-[4/3] overflow-hidden bg-muted"
        >
          <img
            src={post.cover_url}
            alt=""
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </Link>
      )}
    </article>
  );
}