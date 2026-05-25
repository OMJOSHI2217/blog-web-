import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { postsListQuery } from "@/lib/queries";
import { SiteHeader } from "@/components/site-header";
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Inkwell — A quiet place to write" },
      { name: "description", content: "An editorial blogging platform for thoughtful writers and readers." },
    ],
  }),
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(postsListQuery());
  },
  component: Home,
});

function Home() {
  const { data: posts } = useSuspenseQuery(postsListQuery());

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-border">
          <div className="max-w-5xl mx-auto px-6 py-20 md:py-28">
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-6">
              Vol. I · A reading room
            </p>
            <h1 className="font-serif text-5xl md:text-7xl leading-[1.05] max-w-3xl">
              Slow writing for people who still <em>read</em>.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-xl">
              Inkwell is a small, opinionated home for essays, notes, and field
              reports. No metrics. No infinite feed. Just thoughtful pieces.
            </p>
            <div className="mt-8 flex gap-3">
              <Button asChild size="lg">
                <Link to="/register">Start a publication</Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <a href="#latest">Read latest →</a>
              </Button>
            </div>
          </div>
        </section>

        <section id="latest" className="max-w-5xl mx-auto px-6 py-12">
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="font-serif text-2xl italic">Latest</h2>
            <span className="text-xs uppercase tracking-widest text-muted-foreground">
              {posts.length} {posts.length === 1 ? "piece" : "pieces"}
            </span>
          </div>

          {posts.length === 0 ? (
            <div className="py-24 text-center text-muted-foreground">
              <p className="font-serif text-2xl italic mb-2">No essays yet.</p>
              <p>Be the first to write something worth reading.</p>
              <Button asChild className="mt-6">
                <Link to="/register">Start writing</Link>
              </Button>
            </div>
          ) : (
            <div>
              {posts.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          )}
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="max-w-5xl mx-auto px-6 py-8 flex items-center justify-between text-sm text-muted-foreground">
          <span className="font-serif italic">Inkwell</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
