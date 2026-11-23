import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import SiteFooter from "../../components/SiteFooter";
import SubHeader from "../../components/SubHeader";
import { formatPostDate } from "../../lib/posts";
import { SITE_NAME, SITE_URL } from "../../lib/site";
import { getPublishedPost } from "../../lib/posts-server";

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Article not found | Doxa Naturals" };
  return {
    title: `${post.title} | Doxa Naturals`,
    description: post.excerpt || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      url: `/blog/${post.slug}`,
      title: post.title,
      description: post.excerpt || undefined,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
      authors: [SITE_NAME],
      ...(post.coverImage && {
        images: [{ url: post.coverImage, alt: post.title }],
      }),
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt || undefined,
      ...(post.coverImage && { images: [post.coverImage] }),
    },
  };
}

export default function BlogPost({ params }: PageProps<"/blog/[slug]">) {
  return (
    <>
      <SubHeader />
      <main className="page">
        <Suspense fallback={<p className="blog-empty">Loading…</p>}>
          <Article params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function Article({ params }: Pick<PageProps<"/blog/[slug]">, "params">) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const url = `${SITE_URL}/blog/${post.slug}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt || undefined,
      image: post.coverImage ? [post.coverImage] : undefined,
      datePublished: post.publishedAt ?? undefined,
      dateModified: post.updatedAt,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/images/logo.png` },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: "Blog",
          item: `${SITE_URL}/blog`,
        },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];

  return (
    <article className="post">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="page-head">
        <Link className="post-back" href="/blog">
          ← All articles
        </Link>
        <h1>{post.title}</h1>
        <p className="page-updated">
          <time dateTime={post.publishedAt ?? undefined}>
            {formatPostDate(post.publishedAt)}
          </time>
        </p>
      </div>
      {post.coverImage && (
        <div className="post-cover">
          <Image
            src={post.coverImage}
            alt={post.title}
            fill
            sizes="(max-width: 800px) 100vw, 760px"
            priority
          />
        </div>
      )}
      <div
        className="prose post-body"
        // Sanitised on the server in getPublishedPost.
        dangerouslySetInnerHTML={{ __html: post.content }}
      />
    </article>
  );
}
