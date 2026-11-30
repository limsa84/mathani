import { notFound } from "next/navigation";
import { editorDb } from "@/lib/admin";
import { getImams, getNarration } from "@/lib/data/content";
import { NarrationView } from "@/components/discovery/NarrationView";

export default async function PreviewNarration({ params }: PageProps<"/admin/narrations/[id]/apercu">) {
  const { db } = await editorDb();
  const n = await getNarration(Number((await params).id), db);
  if (!n) notFound();
  const imams = await getImams(db);
  return <NarrationView n={n} imam={imams.find((i) => i.id === n.imam_id) ?? null} preview />;
}
