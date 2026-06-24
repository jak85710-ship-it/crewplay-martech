import { notFound } from "next/navigation";
import { DemoSandboxView } from "@/components/demo/DemoSandboxView";
import { getDemoPageBySlug } from "@/lib/data/queries";

export default async function DemoSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const demo = await getDemoPageBySlug(slug);

  if (!demo) notFound();

  return <DemoSandboxView demo={demo} />;
}
