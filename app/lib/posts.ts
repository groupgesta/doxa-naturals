import { toJpeg } from "./image";
import { getSupabase } from "./supabase";

// Blog articles (table: posts). The shop reads published ones with the public
// key (see posts-server.ts). This file is for the dashboard: it reads and
// writes every article as the signed-in admin.

export const BLOG_IMAGE_BUCKET = "blog-images";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  /** HTML written in the editor. Sanitised before it is shown to visitors. */
  content: string;
  published: boolean;
  publishedAt: string | null;
  updatedAt: string;
};

export type PostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_image: string;
  content: string;
  published: boolean;
  published_at: string | null;
  updated_at: string;
};

export const POST_COLUMNS =
  "id,slug,title,excerpt,cover_image,content,published,published_at,updated_at";

export const rowToPost = (r: PostRow): Post => ({
  id: r.id,
  slug: r.slug,
  title: r.title,
  excerpt: r.excerpt,
  coverImage: r.cover_image,
  content: r.content,
  published: r.published,
  publishedAt: r.published_at,
  updatedAt: r.updated_at,
});

export const formatPostDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

export function slugify(title: string): string {
  const s = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  return s || "post";
}

/** Admin: every article, newest first. Content is left out of the list. */
export async function listPosts(): Promise<Post[] | string> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not connected.";
  const { data, error } = await sb
    .from("posts")
    .select(POST_COLUMNS.replace(",content", ""))
    .order("created_at", { ascending: false });
  if (error) return error.message;
  return (data as unknown as Omit<PostRow, "content">[]).map((r) =>
    rowToPost({ ...r, content: "" }),
  );
}

export async function getPostById(id: string): Promise<Post | string | null> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not connected.";
  const { data, error } = await sb
    .from("posts")
    .select(POST_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) return error.message;
  return data ? rowToPost(data as PostRow) : null;
}

export type PostInput = {
  title: string;
  excerpt: string;
  coverImage: string;
  content: string;
  published: boolean;
};

/**
 * Creates (no id) or updates an article. A new article gets a link made from
 * its title; the link of an existing one never changes, so shared links keep
 * working. Resolves to an error message, or the saved article.
 */
export async function savePost(
  input: PostInput,
  existing?: Post,
): Promise<{ error: string } | { post: Post }> {
  const sb = getSupabase();
  if (!sb) return { error: "Supabase is not connected." };

  const fields = {
    title: input.title,
    excerpt: input.excerpt,
    cover_image: input.coverImage,
    content: input.content,
    published: input.published,
    // The publication date is set the first time it goes live.
    published_at: input.published
      ? (existing?.publishedAt ?? new Date().toISOString())
      : (existing?.publishedAt ?? null),
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    const { data, error } = await sb
      .from("posts")
      .update(fields)
      .eq("id", existing.id)
      .select(POST_COLUMNS)
      .single();
    if (error) return { error: error.message };
    return { post: rowToPost(data as PostRow) };
  }

  const base = slugify(input.title);
  for (let n = 1; n <= 20; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const { data, error } = await sb
      .from("posts")
      .insert({ ...fields, slug })
      .select(POST_COLUMNS)
      .single();
    if (!error) return { post: rowToPost(data as PostRow) };
    // 23505: the link is already used by another article, try the next one.
    if (error.code !== "23505") return { error: error.message };
  }
  return { error: "Could not find a free link for this title." };
}

export async function setPublished(post: Post): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not connected.";
  const publish = !post.published;
  const { error } = await sb
    .from("posts")
    .update({
      published: publish,
      published_at: post.publishedAt ?? (publish ? new Date().toISOString() : null),
      updated_at: new Date().toISOString(),
    })
    .eq("id", post.id);
  return error?.message ?? null;
}

export async function deletePost(id: string): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not connected.";
  const { error } = await sb.from("posts").delete().eq("id", id);
  return error?.message ?? null;
}

/** Uploads a picture for an article and resolves to its public URL. */
export async function uploadBlogImage(file: File): Promise<string> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase is not connected.");
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  const jpeg = await toJpeg(file, 1600);
  const path = `${crypto.randomUUID()}.jpg`;
  const { error } = await sb.storage
    .from(BLOG_IMAGE_BUCKET)
    .upload(path, jpeg, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return sb.storage.from(BLOG_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
