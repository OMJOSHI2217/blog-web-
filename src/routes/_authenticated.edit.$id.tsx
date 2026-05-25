import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { PostForm } from "@/components/post-form";

export const Route = createFileRoute("/_authenticated/edit/$id")({
  head: () => ({ meta: [{ title: "Edit — Inkwell" }] }),
  component: EditPostPage,
});

function EditPostPage() {
  const { id } = Route.useParams();
  const { data: post, isLoading } = useQuery({
    queryKey: ["posts", "edit", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("posts").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen">
      <SiteHeader />
      {isLoading || !post ? (
        <div className="max-w-2xl mx-auto px-6 py-16 text-muted-foreground">Loading…</div>
      ) : (
        <PostForm initial={post} />
      )}
    </div>
  );
}