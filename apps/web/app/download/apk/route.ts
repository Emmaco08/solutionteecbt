import { NextResponse } from "next/server";
import { hasR2 } from "@/lib/env";
import { presignDownload, readJson } from "@/lib/r2";
import { isStaffRequest } from "@/lib/auth";
import { PLAY_STORE_URL } from "@/lib/site";

export type ApkInfo = { key: string; version: string; size: number; built_at: string; branch?: string; build?: number };
/** "main" is the build from the main branch (for the team); "test" is the newest build from any other branch (D-060);
 *  "play" is the Google Play version of the newest build, for trying before Play Console (D-112). */
export const apkInfoKey = (channel: string | null | undefined) =>
  channel === "test" ? "apk/test.json" : channel === "play" ? "apk/play.json" : channel === "aab" ? "apk/aab.json" : channel === "windows" ? "apk/windows.json" : "apk/latest.json";

/** GET /download/apk → public cbt.solutiontee.com visitors go to Google Play; staff on admin.solutiontee.com get a 10-minute R2 link. */
export async function GET(req: Request) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
  if (host.startsWith("cbt.") || !(await isStaffRequest())) {
    const res = NextResponse.redirect(PLAY_STORE_URL);
    res.headers.set("Cache-Control", "no-store");
    return res;
  }
  if (!hasR2()) return new NextResponse("Not available", { status: 503 });
  const channel = new URL(req.url).searchParams.get("channel");
  const info = await readJson<ApkInfo>(apkInfoKey(channel));
  if (!info) return new NextResponse("No app file has been uploaded yet.", { status: 404 });
  const url = await presignDownload(info.key, `SolutionTee-CBT-${info.version}.apk`, "application/vnd.android.package-archive");
  const res = NextResponse.redirect(url);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
