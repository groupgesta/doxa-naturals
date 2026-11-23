import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import SiteFooter from "../components/SiteFooter";
import SubHeader from "../components/SubHeader";
import { formatPostDate } from "../lib/posts";
import { getPublishedPosts } from "../lib/posts-server";

export const metadata: Metadata = {
  title: "Blog | Doxa Naturals",
  description:
    "Haircare tips, routines and stories for curls, coils and textured hair, from Doxa Naturals.",
  alternates: {
    canonical: "/blog",
    types: { "application/rss+xml": "/blog/rss.xml" },
  },
  openGraph: {
    type: "website",
    url: "/blog",
    title: "Blog | Doxa Naturals",
    description:
      "Haircare tips, routines and stories for curls, coils and textured hair, from Doxa Naturals.",
  },
};

export default async function Blog() {
  const posts = await getPublishedPosts();
  return (
    <>
      <SubHeader />
      <main className="page">
        <div className="page-head">
          <div className="kicker">The blog</div>
          <h1>Notes on curls, coils and care</h1>
          <p className="page-intro">
            Routines, ingredients and what I am learning along the way.
          </p>
        </div>

        {posts.length === 0 ? (
          <p className="blog-empty">No articles yet. Check back soon.</p>
        ) : (
          <div className="blog-grid">
            {posts.map((p) => (
              <Link className="blog-card" href={`/blog/${p.slug}`} key={p.id}>
                <div className="blog-cover">
                  {p.coverImage ? (
                    <Image
                      src={p.coverImage}
                      alt=""
                      fill
                      sizes="(max-width: 700px) 100vw, 380px"
                    />
                  ) : (
                    <span>Doxa Naturals</span>
                  )}
                </div>
                <time dateTime={p.publishedAt ?? undefined}>
                  {formatPostDate(p.publishedAt)}
                </time>
                <h2>{p.title}</h2>
                {p.excerpt && <p>{p.excerpt}</p>}
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
