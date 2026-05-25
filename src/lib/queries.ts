import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type PostWithAuthor = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  cover_url: string | null;
  published: boolean;
  created_at: string;
  updated_at: string;
  author_id: string;
  profiles: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
};

export const postsListQuery = () =>
  queryOptions({
    queryKey: ["posts", "feed"],
    queryFn: async (): Promise<PostWithAuthor[]> => {
      const { data, error } = await supabase
        .from("posts")
        .select("*, profiles!posts_author_id_fkey(username, display_name, avatar_url)")
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as PostWithAuthor[];
    },
  });

export const postBySlugQuery = (slug: string) =>
  queryOptions({
    queryKey: ["posts", "slug", slug],
    queryFn: async (): Promise<PostWithAuthor | null> => {
      const { data, error } = await supabase
        .from("posts")
        .select("*, profiles!posts_author_id_fkey(username, display_name, avatar_url)")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as PostWithAuthor | null) ?? null;
    },
  });

export type CommentWithAuthor = {
  id: string;
  body: string;
  created_at: string;
  author_id: string;
  profiles: { username: string; display_name: string | null; avatar_url: string | null } | null;
};

export const commentsForPostQuery = (postId: string) =>
  queryOptions({
    queryKey: ["comments", postId],
    queryFn: async (): Promise<CommentWithAuthor[]> => {
      const { data, error } = await supabase
        .from("comments")
        .select("id, body, created_at, author_id, profiles!comments_author_id_fkey(username, display_name, avatar_url)")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as CommentWithAuthor[];
    },
  });

export const myPostsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["posts", "mine", userId],
    queryFn: async (): Promise<PostWithAuthor[]> => {
      const { data, error } = await supabase
        .from("posts")
        .select("*, profiles!posts_author_id_fkey(username, display_name, avatar_url)")
        .eq("author_id", userId)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as PostWithAuthor[];
    },
  });

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80) + "-" + Math.random().toString(36).slice(2, 6);
}