"use client";

import "quill/dist/quill.snow.css";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type Quill from "quill";
import Spinner from "../../../components/Spinner";
import {
  getPostById,
  savePost,
  uploadBlogImage,
  type Post,
} from "../../../lib/posts";

// Only the formats the public blog knows how to show (see posts-server.ts).
const FORMATS = [
  "header",
  "bold",
  "italic",
  "underline",
  "strike",
  "blockquote",
  "list",
  "align",
  "link",
  "image",
];

const TOOLBAR_HTML = `
  <span class="ql-formats">
    <button type="button" class="ql-header" value="2" title="Heading"></button>
    <button type="button" class="ql-header" value="3" title="Subheading"></button>
  </span>
  <span class="ql-formats">
    <button type="button" class="ql-bold" title="Bold"></button>
    <button type="button" class="ql-italic" title="Italic"></button>
    <button type="button" class="ql-underline" title="Underline"></button>
    <button type="button" class="ql-strike" title="Strikethrough"></button>
  </span>
  <span class="ql-formats">
    <button type="button" class="ql-blockquote" title="Quote"></button>
    <button type="button" class="ql-list" value="bullet" title="Bulleted list"></button>
    <button type="button" class="ql-list" value="ordered" title="Numbered list"></button>
  </span>
  <span class="ql-formats">
    <button type="button" class="ql-align" value="" title="Align left"></button>
    <button type="button" class="ql-align" value="center" title="Center"></button>
    <button type="button" class="ql-align" value="right" title="Align right"></button>
  </span>
  <span class="ql-formats">
    <button type="button" class="ql-link" title="Link"></button>
    <button type="button" class="ql-image" title="Picture"></button>
    <button type="button" class="ql-clean" title="Clear formatting"></button>
  </span>
`;

const wordsOf = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** A short summary taken from the start of the article. */
function summaryFrom(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= 160) return flat;
  const cut = flat.slice(0, 160);
  return cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : 160) + "…";
}

/** Writes a new article, or edits the one with this id. */
export default function PostEditor({ id }: { id?: string }) {
  // undefined: still loading. null: no article with this id.
  const [post, setPost] = useState<Post | null | undefined>(
    id ? undefined : null,
  );
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!id) return;
    let alive = true;
    void getPostById(id).then((res) => {
      if (!alive) return;
      if (typeof res === "string") setLoadError(res);
      else setPost(res);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  if (loadError) return <p className="form-error">{loadError}</p>;
  if (post === undefined) return <p className="table-empty">Loading…</p>;
  if (id && post === null)
    return (
      <p className="table-empty">
        This article does not exist.{" "}
        <Link href="/admin/blog">Back to articles</Link>
      </p>
    );
  return <PostForm initial={post ?? undefined} />;
}

function PostForm({ initial }: { initial?: Post }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const quillRef = useRef<Quill | null>(null);

  const [current, setCurrent] = useState<Post | undefined>(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [cover, setCover] = useState(initial?.coverImage ?? "");
  const [words, setWords] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [panel, setPanel] = useState(false);
  const [error, setError] = useState("");

  // Quill touches the DOM directly, so it is loaded in the browser only and
  // mounted once into host elements that React leaves alone.
  useEffect(() => {
    const host = hostRef.current;
    const barHost = barRef.current;
    if (!host || !barHost) return;
    let cancelled = false;

    void import("quill").then(({ default: QuillCtor }) => {
      if (cancelled) return;
      const bar = document.createElement("div");
      bar.innerHTML = TOOLBAR_HTML;
      barHost.appendChild(bar);
      const el = document.createElement("div");
      host.appendChild(el);

      const quill = new QuillCtor(el, {
        theme: "snow",
        placeholder: "Tell your story…",
        formats: FORMATS,
        modules: {
          toolbar: {
            container: bar,
            handlers: {
              image: () => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = "image/*";
                input.onchange = async () => {
                  const file = input.files?.[0];
                  if (!file) return;
                  setUploading(true);
                  setError("");
                  try {
                    const url = await uploadBlogImage(file);
                    const at =
                      quill.getSelection(true)?.index ?? quill.getLength();
                    quill.insertEmbed(at, "image", url, "user");
                    quill.setSelection(at + 1, 0);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Upload failed.");
                  } finally {
                    setUploading(false);
                  }
                };
                input.click();
              },
            },
          },
        },
      });
      if (initial?.content) {
        quill.setContents(quill.clipboard.convert({ html: initial.content }));
      }
      setWords(wordsOf(quill.getText()));
      quill.on("text-change", (_d, _o, source) => {
        setWords(wordsOf(quill.getText()));
        if (source === "user") setDirty(true);
      });
      quillRef.current = quill;
    });

    return () => {
      cancelled = true;
      quillRef.current = null;
      host.innerHTML = "";
      barHost.innerHTML = "";
    };
    // The editor is set up once; later edits live inside Quill.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The title grows with its text.
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  // Leaving with unsaved work asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save(publish: boolean) {
    const quill = quillRef.current;
    if (!quill) return setError("The editor is still loading.");
    if (!title.trim()) {
      titleRef.current?.focus();
      return setError("Give the article a title first.");
    }
    // An empty editor still holds one newline.
    if (quill.getLength() <= 1) {
      quill.focus();
      return setError("The article is empty.");
    }

    setSaving(publish ? "publish" : "draft");
    setError("");
    const summary = excerpt.trim() || summaryFrom(quill.getText());
    const res = await savePost(
      {
        title: title.trim(),
        excerpt: summary,
        coverImage: cover,
        // Quill writes every space as &nbsp;, which stops text from wrapping.
        content: quill.getSemanticHTML().replaceAll("&nbsp;", " "),
        published: publish,
      },
      current,
    );
    setSaving(null);
    if ("error" in res) return setError(res.error);
    if (!excerpt.trim()) setExcerpt(summary);
    // Keep writing in place: only the address bar learns the new article's id.
    if (!current) window.history.replaceState(null, "", `/admin/blog/${res.post.id}`);
    setCurrent(res.post);
    setDirty(false);
  }

  // Ctrl/Cmd+S saves without leaving the keyboard.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveRef.current(current?.published ?? false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current?.published]);

  async function onCover(file?: File) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      setCover(await uploadBlogImage(file));
      setDirty(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  const live = current?.published ?? false;
  const busy = saving !== null || uploading;
  const status = saving
    ? "Saving…"
    : uploading
      ? "Uploading picture…"
      : dirty
        ? "Unsaved changes"
        : current
          ? "All changes saved"
          : "Not saved yet";

  return (
    <div className="pe">
      <header className="pe-bar">
        <div className="pe-row">
          <Link className="pe-back" href="/admin/blog">
            <span aria-hidden="true">←</span> Articles
          </Link>
          <div className="pe-state">
            <span className="pe-doc">{title.trim() || "Untitled article"}</span>
            <span className={`pill ${live ? "ok" : "s-pending"}`}>
              {live ? "Published" : "Draft"}
            </span>
            <span className={dirty ? "pe-status warn" : "pe-status"}>
              {status}
            </span>
          </div>
          <div className="pe-actions">
            <button
              type="button"
              className="pe-details"
              aria-expanded={panel}
              onClick={() => setPanel((o) => !o)}
            >
              Details
            </button>
            {live ? (
              <>
                <button
                  type="button"
                  className="btn secondary small"
                  disabled={busy}
                  onClick={() => save(false)}
                >
                  {saving === "draft" ? <Spinner /> : "Unpublish"}
                </button>
                <button
                  type="button"
                  className="btn small"
                  disabled={busy}
                  onClick={() => save(true)}
                >
                  {saving === "publish" ? <Spinner /> : "Update"}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn secondary small"
                  disabled={busy}
                  onClick={() => save(false)}
                >
                  {saving === "draft" ? <Spinner /> : "Save draft"}
                </button>
                <button
                  type="button"
                  className="btn small"
                  disabled={busy}
                  onClick={() => save(true)}
                >
                  {saving === "publish" ? <Spinner /> : "Publish"}
                </button>
              </>
            )}
          </div>
        </div>
        <div className="pe-ribbon">
          <div className="pe-toolbar" ref={barRef} />
        </div>
      </header>

      {error && (
        <p className="form-error pe-error" role="alert">
          {error}
        </p>
      )}

      <div className="pe-layout">
        <div className="pe-desk">
          <div className="pe-sheet">
            {cover && (
              <figure className="pe-cover">
                <Image
                  src={cover}
                  alt="Cover"
                  fill
                  sizes="(max-width: 900px) 100vw, 680px"
                />
              </figure>
            )}
            <textarea
              ref={titleRef}
              className="pe-title"
              rows={1}
              value={title}
              maxLength={160}
              placeholder="Article title"
              aria-label="Title"
              onChange={(e) => {
                setTitle(e.target.value.replace(/\n/g, " "));
                setDirty(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  quillRef.current?.focus();
                }
              }}
            />
            <div className="pe-editor" ref={hostRef} />
          </div>
        </div>

        <div
          className={panel ? "pe-scrim open" : "pe-scrim"}
          onClick={() => setPanel(false)}
        />
        <aside className={panel ? "pe-side open" : "pe-side"}>
          <div className="pe-side-head">
            <h2>Details</h2>
            <button
              type="button"
              className="x"
              aria-label="Close"
              onClick={() => setPanel(false)}
            >
              ×
            </button>
          </div>

          <section>
            <h3>Summary</h3>
            <textarea
              value={excerpt}
              maxLength={300}
              rows={4}
              placeholder="Shown on the blog list and in search results. Leave empty to use the start of the article."
              aria-label="Summary"
              onChange={(e) => {
                setExcerpt(e.target.value.replace(/\n/g, " "));
                setDirty(true);
              }}
            />
            <small>{excerpt.length} / 300</small>
          </section>

          <section>
            <h3>Cover image</h3>
            {cover ? (
              <div className="pe-thumb">
                <Image src={cover} alt="Cover" fill sizes="300px" />
              </div>
            ) : (
              <p className="pe-hint">No cover yet.</p>
            )}
            <div className="pe-side-actions">
              <label className="btn secondary small">
                {cover ? "Change" : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => onCover(e.target.files?.[0])}
                />
              </label>
              {cover && (
                <button
                  type="button"
                  className="text-btn danger"
                  onClick={() => {
                    setCover("");
                    setDirty(true);
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </section>

          <section>
            <h3>Publishing</h3>
            <p className="pe-hint">
              {live
                ? "Visible on the blog. Updates appear within a minute."
                : "Draft. Only you can see it."}
            </p>
            <p className="pe-hint">
              Address:{" "}
              {current ? (
                <code>/blog/{current.slug}</code>
              ) : (
                "created from the title when you first save."
              )}
            </p>
            {live && current && (
              <a
                className="pe-link"
                href={`/blog/${current.slug}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open the live article ↗
              </a>
            )}
          </section>

          <section>
            <h3>Document</h3>
            <p className="pe-hint">
              {words} {words === 1 ? "word" : "words"}
              {words > 0 &&
                ` · ${Math.max(1, Math.round(words / 220))} min read`}
            </p>
            <p className="pe-hint">
              <kbd>Ctrl</kbd> <kbd>S</kbd> saves your work.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
