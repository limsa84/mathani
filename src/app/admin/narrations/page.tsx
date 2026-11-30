import Link from "next/link";
import { editorDb } from "@/lib/admin";
import { AdminTitle, Flash } from "@/components/admin/ui";
import { StatusBadge, VerificationBadge } from "@/components/ui/bits";
import type { ContentStatus, VerificationStatus } from "@/lib/labels";

export default async function AdminNarrations({ searchParams }: PageProps<"/admin/narrations">) {
  const { db } = await editorDb();
  const { data } = await db.from("narrations").select("id,title,text_ar,status,verification_status,imam_id,source:sources(title)").order("updated_at", { ascending: false }).limit(300);
  return (
    <>
      <AdminTitle title="Narrations"><Link className="btn btn-primary" href="/admin/narrations/nouvelle">Nouvelle narration</Link></AdminTitle>
      <Flash sp={await searchParams} />
      <ul className="grid gap-2">
        {(data ?? []).map((n) => (
          <li key={n.id} className="card flex flex-wrap items-center gap-3 p-4">
            <Link href={`/admin/narrations/${n.id}`} className="min-w-0 flex-1 hover:text-copper">
              <span className="font-semibold">n° {n.id}{n.title ? ` — ${n.title}` : ""}</span>
              <span className="arabic block truncate text-lg">{n.text_ar}</span>
            </Link>
            <span className="text-xs text-muted">{(n.source as unknown as { title: string } | null)?.title ?? "source à identifier"}</span>
            <VerificationBadge status={n.verification_status as VerificationStatus} />
            <StatusBadge status={n.status as ContentStatus} />
          </li>
        ))}
        {!data?.length && <li className="text-sm text-muted">Aucune narration.</li>}
      </ul>
    </>
  );
}
