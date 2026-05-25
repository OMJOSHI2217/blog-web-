import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useState } from "react";
import { commentsForPostQuery, postBySlugQuery } from "@/lib/queries";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

export const Route = createFileRoute("/posts/$slug")({
  loader: async ({ params, context }) => {
    const post = await context.queryClient.ensureQueryData(postBySlugQuery(params.slug));
    if (!post) throw notFound();
    context.queryClient.ensureQueryData(commentsForPostQuery(post.id));
    return { post };
  },
  head: ({ loaderData }) =>
    loaderData?.post
      ? {
          meta: [
            { title: `${loaderData.post.title} — Inkwell` },
            { name: "description", content: loaderData.post.excerpt ?? loaderData.post.body.slice(0, 160) },
            { property: "og:title", content: loaderData.post.title },
            { property: "og:description", content: loaderData.post.excerpt ?? loaderData.post.body.slice(0, 160) },
            ...(loaderData.post.cover_url
              ? [
                  { property: "og:image", content: loaderData.post.cover_url },
                  { name: "twitter:image", content: loaderData.post.cover_url },
                ]
              : []),
          ],
        }
      : {},
  component: PostPage,
});

function PostPage() {
  const { slug } = Route.useParams();
  const { data: post } = useSuspenseQuery(postBySlugQuery(slug));

  if (!post) return null;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <article className="flex-1">
        <header className="max-w-2xl mx-auto px-6 pt-16 pb-10">
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-6">
            {format(new Date(post.created_at), "MMMM d, yyyy")} ·{" "}
            {post.profiles?.display_name || post.profiles?.username}
          </p>
          <h1 className="font-serif text-4xl md:text-6xl leading-[1.08]">{post.title}</h1>
          {post.excerpt && (
            <p className="mt-6 text-xl text-muted-foreground font-serif italic">
              {post.excerpt}
            </p>
          )}
        </header>

        {post.cover_url && (
          <div className="max-w-4xl mx-auto px-6 mb-12">
            <img src={post.cover_url} alt="" className="w-full aspect-[16/9] object-cover" />
          </div>
        )}

        <div className="max-w-2xl mx-auto px-6 prose-content">
          {post.body.split("\n").map((para, i) =>
            para.trim() ? (
              <p key={i} className="font-serif text-xl leading-[1.7] mb-6 text-foreground/90">
                {para}
              </p>
            ) : null,
          )}
        </div>

        <div className="max-w-2xl mx-auto px-6 py-16">
          <div className="border-t border-border pt-10">
            <Comments postId={post.id} authorId={post.author_id} />
          </div>
        </div>
      </article>
    </div>
  );
}

function Comments({ postId, authorId }: { postId: string; authorId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: comments } = useSuspenseQuery(commentsForPostQuery(postId));
  const [body, setBody] = useState("");

  const add = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to comment");
      const { error } = await supabase
        .from("comments")
        .insert({ post_id: postId, body: body.trim(), author_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      qc.invalidateQueries({ queryKey: ["comments", postId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments", postId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <h2 className="font-serif text-2xl italic mb-6">
        Comments <span className="text-muted-foreground">· {comments.length}</span>
      </h2>

      {user ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim()) add.mutate();
          }}
          className="mb-10"
        >
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share your thoughts…"
            className="font-serif"
            rows={3}
          />
          <div className="mt-3 flex justify-end">
            <Button type="submit" disabled={!body.trim() || add.isPending}>
              {add.isPending ? "Posting…" : "Post comment"}
            </Button>
          </div>
        </form>
      ) : (
        <p className="mb-10 text-sm text-muted-foreground">
          <Link to="/login" className="underline underline-offset-4 text-foreground">
            Sign in
          </Link>{" "}
          to leave a comment.
        </p>
      )}

      <ul className="space-y-6">
        {comments.map((c) => (
          <li key={c.id} className="border-l-2 border-border pl-4">
            <div className="flex items-baseline justify-between text-xs text-muted-foreground mb-1">
              <span className="uppercase tracking-widest">
                {c.profiles?.display_name || c.profiles?.username}
                {c.author_id === authorId && (
                  <span className="ml-2 text-accent normal-case tracking-normal not-italic">author</span>
                )}
              </span>
              <span>{format(new Date(c.created_at), "MMM d")}</span>
            </div>
            <p className="font-serif text-lg leading-relaxed">{c.body}</p>
            {user?.id === c.author_id && (
              <button
                onClick={() => remove.mutate(c.id)}
                className="mt-1 text-xs text-muted-foreground hover:text-destructive inline-flex items-center gap-1"
              >
                <Trash2 className="h-3 w-3" /> delete
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}