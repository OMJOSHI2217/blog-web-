import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { SiteHeader } from "@/components/site-header";
import { myPostsQuery } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Pencil, Trash2, PenLine } from "lucide-react";

export const Route = createFileRoute("/_authenticated/my-posts")({
  head: () => ({ meta: [{ title: "My posts — Inkwell" }] }),
  component: MyPostsPage,
});

function MyPostsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: posts = [], isLoading } = useQuery({
    ...myPostsQuery(user?.id ?? ""),
    enabled: !!user,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Deleted.");
      qc.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-6 py-12">
        <div className="flex items-baseline justify-between mb-8">
          <h1 className="font-serif text-4xl italic">My posts</h1>
          <Button asChild>
            <Link to="/new" className="gap-1.5">
              <PenLine className="h-4 w-4" /> New piece
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : posts.length === 0 ? (
          <div className="border border-dashed border-border py-16 text-center">
            <p className="font-serif italic text-2xl mb-2">Nothing here yet.</p>
            <p className="text-muted-foreground mb-6">Your first essay is waiting.</p>
            <Button asChild><Link to="/new">Write something</Link></Button>
          </div>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {posts.map((p) => (
              <li key={p.id} className="py-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <Link
                    to="/posts/$slug"
                    params={{ slug: p.slug }}
                    className="font-serif text-xl hover:text-accent block truncate"
                  >
                    {p.title}
                  </Link>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground mt-1">
                    {format(new Date(p.updated_at), "MMM d, yyyy")} ·{" "}
                    {p.published ? "Published" : "Draft"}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button asChild size="icon" variant="ghost">
                    <Link to="/edit/$id" params={{ id: p.id }} aria-label="Edit">
                      <Pencil className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Delete"
                    onClick={() => {
                      if (confirm(`Delete "${p.title}"?`)) remove.mutate(p.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}