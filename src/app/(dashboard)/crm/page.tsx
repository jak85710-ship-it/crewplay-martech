import { CrmPageClient } from "@/components/crm/CrmPageClient";
import { getAarPosts, getLeads, getTags } from "@/lib/data/queries";
import { getStaleThresholds } from "@/lib/data/settings";

export default async function CrmPage() {
  const [leads, tags, aarPosts, staleThresholds] = await Promise.all([
    getLeads(),
    getTags(),
    getAarPosts(),
    getStaleThresholds(),
  ]);

  return (
    <div className="space-y-6">
      <CrmPageClient
        initialLeads={leads}
        tags={tags}
        aarPosts={aarPosts}
        staleThresholds={staleThresholds}
      />
    </div>
  );
}
