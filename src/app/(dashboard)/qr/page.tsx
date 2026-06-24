import { QrPageClient } from "@/components/qr/QrPageClient";
import { getQrCodes, getQrScans, getVenues } from "@/lib/data/queries";

export default async function QrPage() {
  const [qrCodes, venues, scans] = await Promise.all([
    getQrCodes(),
    getVenues(),
    getQrScans(),
  ]);

  return (
    <div className="space-y-6">
      <QrPageClient qrCodes={qrCodes} venues={venues} scans={scans} />
    </div>
  );
}
