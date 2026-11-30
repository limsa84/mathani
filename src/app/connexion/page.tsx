import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/bits";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: PageProps<"/connexion">) {
  const sp = await searchParams;
  const raw = typeof sp.suite === "string" ? sp.suite : "/compte";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/compte";
  return (
    <>
      <PageHeader eyebrow="Espace personnel" title="Connexion" lead="Enregistrez des versets et des correspondances, prenez des notes et reprenez vos parcours là où vous les avez laissés." />
      <div className="px-4 pb-16"><LoginForm next={next} /></div>
    </>
  );
}
