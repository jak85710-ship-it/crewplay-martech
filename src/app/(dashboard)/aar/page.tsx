import { AarPageClient } from "@/components/aar/AarPageClient";
import { getAarPosts, getLeads } from "@/lib/data/queries";

export default async function AarPage() {
  const [posts, leads] = await Promise.all([getAarPosts(), getLeads()]);

  return (
    <div className="space-y-6">
      <AarPageClient posts={posts} leads={leads} />
    </div>
  );
}
