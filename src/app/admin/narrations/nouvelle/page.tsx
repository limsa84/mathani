import { editorDb } from "@/lib/admin";
import { getImams } from "@/lib/data/content";
import { AdminTitle, Flash } from "@/components/admin/ui";
import { NarrationFields } from "@/components/admin/NarrationFields";
import { createNarration } from "../actions";

export default async function NewNarration({ searchParams }: PageProps<"/admin/narrations/nouvelle">) {
  const { db } = await editorDb();
  const [imams, { data: sources }] = await Promise.all([getImams(db), db.from("sources").select("id,title,author").order("title")]);
  return (
    <>
      <AdminTitle title="Nouvelle narration" back={{ href: "/admin/narrations", label: "Narrations" }} />
      <Flash sp={await searchParams} />
      <form action={createNarration} className="card grid gap-4 p-5">
        <NarrationFields imams={imams} sources={sources ?? []} withStatus={false} />
        <div><button className="btn btn-primary">Enregistrer en brouillon</button></div>
      </form>
    </>
  );
}
