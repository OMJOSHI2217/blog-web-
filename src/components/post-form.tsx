import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { slugify } from "@/lib/queries";
import { toast } from "sonner";
import { Upload, X } from "lucide-react";

type Initial = {
  id?: string;
  title?: string;
  excerpt?: string | null;
  body?: string;
  cover_url?: string | null;
  published?: boolean;
  slug?: string;
};

export function PostForm({ initial }: { initial?: Initial }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const editing = Boolean(initial?.id);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [coverUrl, setCoverUrl] = useState<string | null>(initial?.cover_url ?? null);
  const [published, setPublished] = useState(initial?.published ?? true);
  const [uploading, setUploading] = useState(false);

  async function uploadCover(file: File) {
    if (!user) return;
    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("post-covers").upload(path, file, { upsert: false });
    if (error) {
      toast.error(error.message);
      setUploading(false);
      return;
    }
    const { data } = supabase.storage.from("post-covers").getPublicUrl(path);
    setCoverUrl(data.publicUrl);
    setUploading(false);
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      if (!title.trim() || !body.trim()) throw new Error("Title and body are required");
      const payload = {
        title: title.trim(),
        excerpt: excerpt.trim() || null,
        body: body.trim(),
        cover_url: coverUrl,
        published,
      };
      if (editing && initial?.id) {
        const { error } = await supabase.from("posts").update(payload).eq("id", initial.id);
        if (error) throw error;
        return { slug: initial.slug! };
      } else {
        const slug = slugify(title);
        const { data, error } = await supabase
          .from("posts")
          .insert({ ...payload, slug, author_id: user.id })
          .select("slug")
          .single();
        if (error) throw error;
        return { slug: data.slug };
      }
    },
    onSuccess: ({ slug }) => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      toast.success(editing ? "Updated." : "Published.");
      navigate({ to: "/posts/$slug", params: { slug } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="max-w-2xl mx-auto px-6 py-12 space-y-6"
    >
      <h1 className="font-serif text-4xl italic">{editing ? "Edit piece" : "New piece"}</h1>

      <div>
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="An untitled essay"
          className="font-serif text-2xl h-14"
          required
        />
      </div>

      <div>
        <Label htmlFor="excerpt">Excerpt (optional)</Label>
        <Input
          id="excerpt"
          value={excerpt ?? ""}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="A short line to draw readers in."
        />
      </div>

      <div>
        <Label>Cover image</Label>
        {coverUrl ? (
          <div className="relative">
            <img src={coverUrl} alt="" className="w-full aspect-[16/9] object-cover border border-border" />
            <button
              type="button"
              onClick={() => setCoverUrl(null)}
              className="absolute top-2 right-2 bg-background/90 border border-border p-1.5"
              aria-label="Remove cover"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <label className="border border-dashed border-border aspect-[16/9] flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors text-muted-foreground">
            <Upload className="h-6 w-6 mb-2" />
            <span className="text-sm">{uploading ? "Uploading…" : "Click to upload cover"}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadCover(f);
              }}
            />
          </label>
        )}
      </div>

      <div>
        <Label htmlFor="body">Body</Label>
        <Textarea
          id="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={18}
          className="font-serif text-lg leading-relaxed"
          placeholder="Begin where you must…"
          required
        />
      </div>

      <div className="flex items-center justify-between border-t border-border pt-6">
        <label className="flex items-center gap-3 text-sm">
          <Switch checked={published} onCheckedChange={setPublished} />
          <span>{published ? "Publish immediately" : "Save as draft"}</span>
        </label>
        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending ? "Saving…" : editing ? "Save changes" : "Publish"}
        </Button>
      </div>
    </form>
  );
}