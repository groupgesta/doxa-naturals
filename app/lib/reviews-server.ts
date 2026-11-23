import { cacheLife, cacheTag } from "next/cache";
import {
  REVIEW_COLUMNS,
  rowToReview,
  type Review,
  type ReviewRow,
} from "./reviews";
import { getSupabase } from "./supabase";

/** Published reviews for the landing page, newest first. Cached a minute. */
export async function getPublishedReviews(): Promise<Review[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("reviews");

  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("published", true)
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return (data as ReviewRow[]).map(rowToReview);
}
