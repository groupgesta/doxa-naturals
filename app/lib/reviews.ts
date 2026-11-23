import { getSupabase } from "./supabase";

// Customer reviews (table: reviews). The shop reads published ones with the
// public key (see reviews-server.ts). This file is for the dashboard.

export type Review = {
  id: string;
  author: string;
  /** Short line under the name, e.g. "Port Louis" or "Type 4 curls". */
  detail: string;
  text: string;
  published: boolean;
  createdAt: string;
};

export type ReviewRow = {
  id: string;
  author: string;
  detail: string;
  text: string;
  published: boolean;
  created_at: string;
};

export const REVIEW_COLUMNS = "id,author,detail,text,published,created_at";

export const rowToReview = (r: ReviewRow): Review => ({
  id: r.id,
  author: r.author,
  detail: r.detail,
  text: r.text,
  published: r.published,
  createdAt: r.created_at,
});

export async function listReviews(): Promise<Review[] | string> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not connected.";
  const { data, error } = await sb
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .order("created_at", { ascending: false });
  if (error) return error.message;
  return (data as ReviewRow[]).map(rowToReview);
}

export type ReviewInput = {
  author: string;
  detail: string;
  text: string;
  published: boolean;
};

export async function saveReview(
  input: ReviewInput,
  id?: string,
): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not connected.";
  const { error } = id
    ? await sb.from("reviews").update(input).eq("id", id)
    : await sb.from("reviews").insert(input);
  return error?.message ?? null;
}

export async function setReviewPublished(r: Review): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not connected.";
  const { error } = await sb
    .from("reviews")
    .update({ published: !r.published })
    .eq("id", r.id);
  return error?.message ?? null;
}

export async function deleteReview(id: string): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not connected.";
  const { error } = await sb.from("reviews").delete().eq("id", id);
  return error?.message ?? null;
}
