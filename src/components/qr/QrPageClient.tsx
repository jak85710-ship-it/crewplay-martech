"use client";

import { useEffect, useState, useTransition } from "react";
import QRCode from "qrcode";
import {
  createQrCode,
  createVenue,
  deleteQrCode,
} from "@/app/actions/qr";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { Plus, Trash2, Download } from "lucide-react";
import { ScanTrendChart } from "@/components/qr/ScanTrendChart";
import type { QrScanRecord } from "@/lib/qr/scan-stats";
import type { QrCode as QrCodeType, Venue } from "@/lib/data/local-store";

interface QrPageClientProps {
  qrCodes: (QrCodeType & { venue?: Venue })[];
  venues: Venue[];
  scans: QrScanRecord[];
}

function QrImage({ url }: { url: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    QRCode.toDataURL(url, {
      width: 200,
      margin: 2,
      color: { dark: "#000000", light: "#ffffff" },
    }).then(setDataUrl);
  }, [url]);

  if (!dataUrl) {
    return (
      <div className="flex h-[200px] w-[200px] items-center justify-center rounded-lg bg-white/10 text-xs text-muted">
        載入中...
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={dataUrl} alt="QR Code" className="rounded-lg" width={200} height={200} />
  );
}

export function QrPageClient({ qrCodes, venues, scans }: QrPageClientProps) {
  const [pending, startTransition] = useTransition();
  const [venueId, setVenueId] = useState(venues[0]?.id ?? "");
  const [destType, setDestType] = useState<"website" | "line">("website");
  const [newVenueName, setNewVenueName] = useState("");
  const [newVenueSport, setNewVenueSport] = useState("羽球");
  const [newVenueCity, setNewVenueCity] = useState("台北市");
  const [error, setError] = useState<string | null>(null);

  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";

  const handleCreateQr = () => {
    if (!venueId) return;
    setError(null);
    startTransition(async () => {
      try {
        await createQrCode({
          venue_id: venueId,
          destination_type: destType,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "建立失敗");
      }
    });
  };

  const handleCreateVenue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVenueName.trim()) return;
    startTransition(async () => {
      const venue = await createVenue({
        name: newVenueName.trim(),
        sport: newVenueSport,
        city: newVenueCity,
      });
      setVenueId(venue.id);
      setNewVenueName("");
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("確定刪除此 QR Code？")) return;
    startTransition(async () => {
      await deleteQrCode(id);
    });
  };

  const downloadQrPng = async (trackUrl: string, venueName: string) => {
    const dataUrl = await QRCode.toDataURL(trackUrl, {
      width: 512,
      margin: 2,
      color: { dark: "#000000", light: "#ffffff" },
    });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${venueName}-crewplay-qr.png`;
    link.click();
  };

  const sortedByScans = [...qrCodes].sort(
    (a, b) => b.scan_count - a.scan_count
  );

  return (
    <>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">QR Code 追蹤</h1>
        <p className="mt-1 text-sm text-muted">
          為各場館生成專屬 QR Code，掃描自動帶入 UTM 來源參數
        </p>
      </header>

      <ScanTrendChart scans={scans} venues={venues} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-xl border border-card-border bg-card p-5">
            <h2 className="mb-4 font-semibold">新增場館</h2>
            <form onSubmit={handleCreateVenue} className="space-y-3">
              <Field label="場館名稱">
                <Input
                  value={newVenueName}
                  onChange={(e) => setNewVenueName(e.target.value)}
                  placeholder="C 羽球館"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="運動項目">
                  <Input
                    value={newVenueSport}
                    onChange={(e) => setNewVenueSport(e.target.value)}
                  />
                </Field>
                <Field label="城市">
                  <Input
                    value={newVenueCity}
                    onChange={(e) => setNewVenueCity(e.target.value)}
                  />
                </Field>
              </div>
              <Button type="submit" size="sm" variant="secondary" disabled={pending}>
                <Plus className="h-3.5 w-3.5" />
                新增場館
              </Button>
            </form>
          </div>

          <div className="rounded-xl border border-card-border bg-card p-5">
            <h2 className="mb-4 font-semibold">生成 QR Code</h2>
            <div className="space-y-3">
              <Field label="選擇場館">
                <Select
                  value={venueId}
                  onChange={(e) => setVenueId(e.target.value)}
                >
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}（{v.city} · {v.sport}）
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="導流目標">
                <Select
                  value={destType}
                  onChange={(e) =>
                    setDestType(e.target.value as "website" | "line")
                  }
                >
                  <option value="website">CrewPlay 官網</option>
                  <option value="line">LINE 官方帳號</option>
                </Select>
              </Field>
              {error && <p className="text-sm text-red-400">{error}</p>}
              <Button onClick={handleCreateQr} disabled={pending || !venueId}>
                <Plus className="h-4 w-4" />
                生成 QR Code
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-card-border bg-card p-5">
          <h2 className="mb-4 font-semibold">掃描排行榜</h2>
          {sortedByScans.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              尚無 QR Code
            </p>
          ) : (
            <div className="space-y-2">
              {sortedByScans.map((qr, idx) => (
                <div
                  key={qr.id}
                  className="flex items-center justify-between rounded-lg border border-card-border bg-background px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500/20 text-xs font-bold text-brand-500">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium">
                        {qr.venue?.name ?? "未知場館"}
                      </p>
                      <p className="text-xs text-muted">
                        {qr.destination_type === "line" ? "LINE" : "官網"} ·{" "}
                        {qr.code}
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-bold text-brand-500">
                    {qr.scan_count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {qrCodes.length > 0 && (
        <section>
          <h2 className="mb-4 font-semibold">所有 QR Code</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {qrCodes.map((qr) => {
              const trackUrl = `${baseUrl}/api/qr/${qr.code}`;
              return (
                <div
                  key={qr.id}
                  className="rounded-xl border border-card-border bg-card p-5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{qr.venue?.name}</p>
                      <Badge color="#1E3A5F" className="mt-1">
                        {qr.destination_type === "line" ? "LINE OA" : "官網"}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(qr.id)}
                      className="text-muted hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex justify-center rounded-lg bg-white p-3">
                    <QrImage url={trackUrl} />
                  </div>

                  <p className="mt-3 break-all text-xs text-muted">{trackUrl}</p>
                  <p className="mt-1 text-sm">
                    掃描次數：
                    <span className="font-bold text-brand-500">
                      {qr.scan_count}
                    </span>
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3">
                    <a
                      href={trackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-brand-500 hover:underline"
                    >
                      測試掃描
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        downloadQrPng(
                          trackUrl,
                          qr.venue?.name ?? "venue"
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-brand-500"
                    >
                      <Download className="h-3 w-3" />
                      下載 PNG
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
