"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  deleteReview,
  listReviews,
  saveReview,
  setReviewPublished,
  type Review,
} from "../../../lib/reviews";
import { useBusy } from "../../../lib/use-busy";
import Spinner from "../../../components/Spinner";
import DataTable, { type Column } from "../../components/DataTable";

export default function ReviewsView() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [error, setError] = useState("");
  // undefined: closed, null: new review, Review: editing
  const [editing, setEditing] = useState<Review | null | undefined>();

  const reload = useCallback(async () => {
    const res = await listReviews();
    if (typeof res === "string") setError(res);
    else setReviews(res);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const columns: Column<Review>[] = [
    {
      id: "author",
      header: "Customer",
      primary: true,
      hideLabel: true,
      cell: (r) => (
        <span className="o-who">
          <strong>{r.author}</strong>
          {r.detail && <small>{r.detail}</small>}
        </span>
      ),
    },
    {
      id: "text",
      header: "Review",
      cell: (r) => (
        <span className="review-snippet">
          {r.text.length > 120 ? `${r.text.slice(0, 120)}…` : r.text}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (r) => (
        <span className={`pill ${r.published ? "ok" : "s-pending"}`}>
          {r.published ? "Published" : "Hidden"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      align: "right",
      primary: true,
      hideLabel: true,
      cell: (r) => (
        <RowActions review={r} onEdit={() => setEditing(r)} onChanged={reload} />
      ),
    },
  ];

  return (
    <>
      <div className="admin-head">
        <div>
          <div className="kicker">Reviews</div>
          <h1>Customer reviews</h1>
        </div>
        <button className="btn" onClick={() => setEditing(null)}>
          + Add review
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      <DataTable
        label="Reviews"
        columns={columns}
        rows={reviews ?? []}
        rowKey={(r) => r.id}
        template="1.4fr 3fr 1fr 1.8fr"
        pageSize={10}
        empty={
          reviews === null ? "Loading…" : "No reviews yet. Add the first one."
        }
      />

      <p className="admin-foot">
        Published reviews appear on the landing page within a minute. Hidden
        ones are only visible here.
      </p>

      {editing !== undefined && (
        <ReviewDialog
          review={editing ?? undefined}
          onClose={() => setEditing(undefined)}
          onSaved={reload}
        />
      )}
    </>
  );
}

function RowActions({
  review: r,
  onEdit,
  onChanged,
}: {
  review: Review;
  onEdit: () => void;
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
      <button className="text-btn" onClick={onEdit}>
        Edit
      </button>
      <button
        className="text-btn"
        disabled={pending !== null}
        onClick={() => run("publish", () => setReviewPublished(r))}
      >
        {pending === "publish" ? (
          <Spinner />
        ) : r.published ? (
          "Hide"
        ) : (
          "Publish"
        )}
      </button>
      {confirming ? (
        <>
          <button
            className="text-btn danger"
            disabled={pending !== null}
            onClick={() => run("delete", () => deleteReview(r.id))}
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

function ReviewDialog({
  review,
  onClose,
  onSaved,
}: {
  review?: Review;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const author = String(f.get("author") ?? "").trim();
    const detail = String(f.get("detail") ?? "").trim();
    const text = String(f.get("text") ?? "").trim();
    if (!author) return setError("Enter the name of the customer.");
    if (!text) return setError("Enter the review.");

    setBusy(true);
    const err = await saveReview(
      { author, detail, text, published: f.get("published") === "on" },
      review?.id,
    );
    if (err) {
      setBusy(false);
      return setError(err);
    }
    await onSaved();
    setBusy(false);
    ref.current?.close();
  }

  return (
    <dialog
      ref={ref}
      className="dialog"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
    >
      <form onSubmit={onSubmit} noValidate>
        <div className="dialog-head">
          <h2>{review ? "Edit review" : "Add review"}</h2>
          <button
            type="button"
            className="x"
            aria-label="Close"
            onClick={() => ref.current?.close()}
          >
            ×
          </button>
        </div>

        <div className="dialog-body">
          <div className="row2">
            <label className="field">
              <span>Customer name</span>
              <input name="author" defaultValue={review?.author} required />
            </label>
            <label className="field">
              <span>Detail (optional)</span>
              <input
                name="detail"
                defaultValue={review?.detail}
                placeholder="e.g. Port Louis"
              />
            </label>
          </div>
          <label className="field">
            <span>Review</span>
            <textarea name="text" rows={5} defaultValue={review?.text} required />
          </label>
          <label className="review-check">
            <input
              type="checkbox"
              name="published"
              defaultChecked={review?.published ?? true}
            />
            <span>Show on the website</span>
          </label>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="dialog-foot">
          <button
            type="button"
            className="btn secondary"
            onClick={() => ref.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? <><Spinner /> Saving</> : review ? "Save changes" : "Add review"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
