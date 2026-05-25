import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { PostForm } from "@/components/post-form";

export const Route = createFileRoute("/_authenticated/new")({
  head: () => ({ meta: [{ title: "New piece — Inkwell" }] }),
  component: NewPostPage,
});

function NewPostPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <PostForm />
    </div>
  );
}