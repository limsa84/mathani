import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDiscovery } from "@/lib/data/content";
import { DiscoveryView } from "@/components/discovery/DiscoveryView";
import { versesOccurrencesForDiscovery } from "@/lib/data/discovery-helpers";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/correspondances/[slug]">): Promise<Metadata> {
  const d = await getDiscovery((await params).slug).catch(() => null);
  return d ? { title: d.title, description: d.question } : { title: "Correspondance" };
}

export default async function DiscoveryPage({ params }: PageProps<"/correspondances/[slug]">) {
  const d = await getDiscovery((await params).slug);
  if (!d || d.status !== "publie") notFound();
  const verseOcc = await versesOccurrencesForDiscovery(d);
  return <DiscoveryView d={d} verseOcc={verseOcc} />;
}
