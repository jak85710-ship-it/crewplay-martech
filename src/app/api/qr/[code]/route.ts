import { NextRequest, NextResponse } from "next/server";
import { recordQrScan } from "@/app/actions/qr";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const userAgent = request.headers.get("user-agent");

  const result = await recordQrScan(code, userAgent);

  if (!result) {
    return NextResponse.json({ error: "QR code not found" }, { status: 404 });
  }

  return NextResponse.redirect(result.redirectUrl);
}
