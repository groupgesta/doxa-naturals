import { cacheLife, cacheTag } from "next/cache";
import sanitizeHtml from "sanitize-html";
import { POST_COLUMNS, rowToPost, type Post, type PostRow } from "./posts";
import { getSupabase } from "./supabase";

// Published articles for the public blog, read with the public key (row level
// security only lets visitors see published ones). Cached for a minute, like
// the product catalogue.

/** Only what the editor can produce. Anything else is dropped before display. */
function clean(html: string, title: string): string {
  // Older articles were saved with &nbsp; for every space, which stops the
  // text from wrapping. Plain spaces fix them without touching the database.
  const spaced = html.replaceAll("&nbsp;", " ").replaceAll(" ", " ");
  return sanitizeHtml(spaced, {
    allowedTags: [
      "p", "br", "h1", "h2", "h3", "strong", "em", "u", "s", "a",
      "ul", "ol", "li", "blockquote", "pre", "code", "img", "span",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "loading"],
    },
    allowedClasses: { "*": ["ql-align-*", "ql-indent-*", "ql-size-*"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    transformTags: {
      // Pictures made in the editor have no alt text: use the article title.
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, alt: attribs.alt || title, loading: "lazy" },
      }),
      a: sanitizeHtml.simpleTransform("a", {
        target: "_blank",
        rel: "noopener noreferrer",
      }),
    },
  });
}

const rows = (data: unknown): Post[] =>
  (data as PostRow[]).map((r) => {
    const post = rowToPost(r);
    return { ...post, content: clean(post.content, post.title) };
  });

/** Published articles, newest first. Content is left out of the list. */
export async function getPublishedPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");

  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("posts")
    .select(POST_COLUMNS.replace(",content", ""))
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (error || !data) return [];
  return rows(
    (data as unknown as Omit<PostRow, "content">[]).map((r) => ({
      ...r,
      content: "",
    })),
  );
}

export async function getPublishedPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");

  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb
    .from("posts")
    .select(POST_COLUMNS)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error || !data) return null;
  return rows([data])[0];
}
