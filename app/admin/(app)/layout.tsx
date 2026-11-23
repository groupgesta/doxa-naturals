import { Suspense } from "react";
import AdminShell from "../AdminShell";

// Some admin pages have a dynamic segment (/admin/blog/[id]), so the current
// path is only known at request time. The shell streams in behind Suspense.
export default function AppLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="admin-loading">Loading…</div>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
