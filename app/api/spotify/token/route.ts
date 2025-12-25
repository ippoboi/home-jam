import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const h = await headers();

  const session = await auth.api.getSession({ headers: h });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Better Auth OAuth docs: getAccessToken will refresh if expired.
    // providerId must match the social provider id configured in lib/auth.ts
    const result = (await auth.api.getAccessToken({
      headers: h,
      body: { providerId: "spotify" },
    })) as { accessToken?: string };

    if (!result?.accessToken) {
      return NextResponse.json(
        { error: "No Spotify account linked" },
        { status: 400 }
      );
    }

    return NextResponse.json({ accessToken: result.accessToken });
  } catch (error) {
    console.error("[/api/spotify/token] error", error);
    return NextResponse.json(
      { error: "Failed to retrieve Spotify access token" },
      { status: 500 }
    );
  }
}
