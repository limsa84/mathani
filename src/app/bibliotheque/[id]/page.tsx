import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getImams, getNarration } from "@/lib/data/content";
import { NarrationView } from "@/components/discovery/NarrationView";

export const revalidate = 300;
export const metadata: Metadata = { title: "Narration" };

export default async function NarrationPage({ params }: PageProps<"/bibliotheque/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [n, imams] = await Promise.all([getNarration(id), getImams()]);
  if (!n || n.status !== "publie") notFound();
  return <NarrationView n={n} imam={imams.find((i) => i.id === n.imam_id) ?? null} />;
}
