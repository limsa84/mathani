import { NextResponse, type NextRequest } from "next/server";
import { sessionDb } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const raw = request.nextUrl.searchParams.get("suite") ?? "/compte";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/compte";
  if (code) {
    const db = await sessionDb();
    await db.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next, request.url));
}
