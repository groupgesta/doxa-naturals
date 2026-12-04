"use client";

import { useEffect, useRef, useState } from "react";

/** One testimonial. Long text is cut after a few lines with a "Read more" toggle. */
export default function ReviewCard({
  text,
  author,
  detail,
  delay,
}: {
  text: string;
  author: string;
  detail: string;
  delay: string;
}) {
  const quote = useRef<HTMLQuoteElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);

  // Only offer the toggle when the text really is cut. Re-checked on resize
  // because the card width changes how many lines the text takes.
  useEffect(() => {
    const el = quote.current;
    if (!el) return;
    const check = () => {
      if (!open) setLong(el.scrollHeight > el.clientHeight + 1);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, text]);

  return (
    <figure
      className="review"
      data-reveal
      style={{ "--d": delay } as React.CSSProperties}
    >
      <blockquote ref={quote} className={open ? "open" : undefined}>
        {text}
      </blockquote>
      {long && (
        <button
          type="button"
          className="review-more"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Show less" : "Read more"}
        </button>
      )}
      {(author || detail) && (
        <figcaption>
          {author && <strong>{author}</strong>}
          {detail && <span>{detail}</span>}
        </figcaption>
      )}
    </figure>
  );
}
