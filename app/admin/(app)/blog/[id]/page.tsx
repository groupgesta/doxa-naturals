import { Suspense } from "react";
import PostEditor from "../PostEditor";

export default function EditPostPage({ params }: PageProps<"/admin/blog/[id]">) {
  return (
    <Suspense fallback={<p className="table-empty">Loading…</p>}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({
  params,
}: Pick<PageProps<"/admin/blog/[id]">, "params">) {
  const { id } = await params;
  return <PostEditor id={id} />;
}
