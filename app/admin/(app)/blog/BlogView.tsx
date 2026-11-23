"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  deletePost,
  formatPostDate,
  listPosts,
  setPublished,
  type Post,
} from "../../../lib/posts";
import { useBusy } from "../../../lib/use-busy";
import Spinner from "../../../components/Spinner";
import DataTable, { type Column } from "../../components/DataTable";

export default function BlogView() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    const res = await listPosts();
    if (typeof res === "string") setError(res);
    else setPosts(res);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const columns: Column<Post>[] = [
    {
      id: "title",
      header: "Article",
      primary: true,
      hideLabel: true,
      cell: (p) => (
        <span className="o-who">
          <strong>{p.title}</strong>
          <small>/blog/{p.slug}</small>
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (p) => (
        <span className={`pill ${p.published ? "ok" : "s-pending"}`}>
          {p.published ? "Published" : "Draft"}
        </span>
      ),
    },
    {
      id: "date",
      header: "Date",
      cell: (p) =>
        p.published
          ? formatPostDate(p.publishedAt)
          : formatPostDate(p.updatedAt),
    },
    {
      id: "actions",
      header: "Actions",
      align: "right",
      primary: true,
      hideLabel: true,
      cell: (p) => <RowActions post={p} onChanged={reload} />,
    },
  ];

  return (
    <>
      <div className="admin-head">
        <div>
          <div className="kicker">Blog</div>
          <h1>Articles</h1>
        </div>
        <Link className="btn" href="/admin/blog/new">
          + New article
        </Link>
      </div>

      {error && <p className="form-error">{error}</p>}

      <DataTable
        label="Articles"
        columns={columns}
        rows={posts ?? []}
        rowKey={(p) => p.id}
        template="2.6fr 1fr 1.2fr 1.8fr"
        pageSize={10}
        empty={
          posts === null
            ? "Loading…"
            : "No articles yet. Write your first one."
        }
      />

      <p className="admin-foot">
        Published articles appear on the blog within a minute. Drafts are only
        visible here.
      </p>
    </>
  );
}

function RowActions({
  post: p,
  onChanged,
}: {
  post: Post;
  onChanged: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, act] = useBusy();

  const run = (key: string, op: () => Promise<string | null>) =>
    act(key, async () => {
      const err = await op();
      if (!err) await onChanged();
      return err;
    });

  return (
    <span className="row-actions">
      <Link className="text-btn" href={`/admin/blog/${p.id}`}>
        Edit
      </Link>
      {p.published && (
        <a
          className="text-btn"
          href={`/blog/${p.slug}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          View ↗
        </a>
      )}
      <button
        className="text-btn"
        disabled={pending !== null}
        onClick={() => run("publish", () => setPublished(p))}
      >
        {pending === "publish" ? (
          <Spinner />
        ) : p.published ? (
          "Unpublish"
        ) : (
          "Publish"
        )}
      </button>
      {confirming ? (
        <>
          <button
            className="text-btn danger"
            disabled={pending !== null}
            onClick={() => run("delete", () => deletePost(p.id))}
          >
            {pending === "delete" ? <Spinner /> : "Confirm delete"}
          </button>
          <button className="text-btn" onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </>
      ) : (
        <button className="text-btn danger" onClick={() => setConfirming(true)}>
          Delete
        </button>
      )}
    </span>
  );
}
