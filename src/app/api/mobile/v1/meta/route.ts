import { getLineLoginProvider } from "@/lib/mobile/line-login";
import { mobileJson, mobileOptions } from "@/lib/mobile/http";
import {
  CITY_OPTIONS,
  DAY_OPTIONS,
  LEVEL_OPTIONS,
  SLOT_OPTIONS,
  SPORT_OPTIONS,
} from "@/lib/mobile/sessions";

export const OPTIONS = mobileOptions;

export async function GET() {
  const line = getLineLoginProvider();
  return mobileJson({
    apiVersion: 1,
    minAppVersion: "1.0.0",
    webUrl: process.env.NEXT_PUBLIC_CREWPLAY_SITE_URL ?? "https://www.crewplay.tw",
    lineLogin: line?.name ?? null,
    // The iOS app signs in with LINE's native SDK when this is set, and in the browser otherwise.
    lineChannelId: line?.channelId ?? null,
    lineOaUrl: process.env.NEXT_PUBLIC_LINE_OA_URL ?? null,
    sports: SPORT_OPTIONS,
    cities: CITY_OPTIONS,
    days: DAY_OPTIONS,
    levels: LEVEL_OPTIONS,
    slots: SLOT_OPTIONS,
  });
}
