import { NextResponse } from "next/server";
import { env, hasR2 } from "@/lib/env";
import { readJson } from "@/lib/r2";
import { apkInfoKey, type ApkInfo } from "@/app/download/apk/route";

import { PLAY_STORE_URL } from "@/lib/site";

/**
 * GET /api/app/latest → ?channel=windows for the Windows installer (D-166), ?channel=play for the newest Play version,
 * ?channel=aab for the Play Console bundle metadata. The public direct Android APK channel is retired (app is on Google Play).
 */
export async function GET(req: Request) {
  if (!hasR2()) return NextResponse.json({ error: "Not available" }, { status: 503 });
  const channel = new URL(req.url).searchParams.get("channel");
  if (!channel || channel === "main") {
    return NextResponse.json({ error: "Android app is now on Google Play", play_url: PLAY_STORE_URL }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const info = await readJson<ApkInfo>(apkInfoKey(channel));
  if (!info) return NextResponse.json({ error: "No app yet" }, { status: 404 });
  // Downloads come from the public website (D-125); old apps that still ask admin.solutiontee.com get the same link.
  const reqUrl = new URL(req.url);
  const origin = /(^|\.)solutiontee\.com$/.test(reqUrl.hostname) ? env.publicUrl.replace(/\/+$/, "") : reqUrl.origin;
  const res = NextResponse.json({
    version: info.version, build: info.build ?? null, size: info.size, built_at: info.built_at,
    url: channel === "windows" ? `${origin}/download/windows` : channel === "play" ? PLAY_STORE_URL : `${origin}/download/apk?channel=${channel}`,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
