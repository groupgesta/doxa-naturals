import type { MetadataRoute } from "next";
import { getPublishedPosts } from "./lib/posts-server";
import { SITE_URL } from "./lib/site";

const pages = [
  { path: "", priority: 1 },
  { path: "/blog", priority: 0.7 },
  { path: "/faq", priority: 0.6 },
  { path: "/collection-and-payment", priority: 0.6 },
  { path: "/contact", priority: 0.5 },
  { path: "/privacy", priority: 0.3 },
  { path: "/terms", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedPosts();
  return [
    ...pages.map((p) => ({
      url: `${SITE_URL}${p.path}`,
      ...(p.path === "/blog" && posts[0] && { lastModified: posts[0].updatedAt }),
      changeFrequency: (p.path === "/blog" ? "weekly" : "monthly") as
        | "weekly"
        | "monthly",
      priority: p.priority,
    })),
    ...posts.map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}
