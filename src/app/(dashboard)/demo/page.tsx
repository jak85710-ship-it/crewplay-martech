import { DemoPageClient } from "@/components/demo/DemoPageClient";
import { getDemoPages } from "@/lib/data/queries";

export default async function DemoPage() {
  const demos = await getDemoPages();

  return (
    <div className="space-y-6">
      <DemoPageClient demos={demos} />
    </div>
  );
}
