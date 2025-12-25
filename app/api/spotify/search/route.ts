import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SpotifyApi, type AccessToken } from "@spotify/web-api-ts-sdk";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q");
  const roomId = searchParams.get("roomId");

  if (!query || !roomId) {
    return NextResponse.json(
      { error: "Missing query or roomId" },
      { status: 400 }
    );
  }

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Get the room to find the host's token
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: { hostId: true },
    });

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Get host's Spotify token
    const account = await prisma.account.findFirst({
      where: {
        userId: room.hostId,
        providerId: "spotify",
      },
      select: {
        accessToken: true,
      },
    });

    if (!account || !account.accessToken) {
      return NextResponse.json(
        { error: "Host Spotify account not connected" },
        { status: 400 }
      );
    }

    const token: AccessToken = {
      access_token: account.accessToken,
      token_type: "Bearer",
      expires_in: 3600,
      refresh_token: "",
    };

    const api = SpotifyApi.withAccessToken(
      process.env.SPOTIFY_CLIENT_ID!,
      token
    );

    const results = await api.search(query, ["track"], "US", 20);
    return NextResponse.json(results.tracks.items);
  } catch (error) {
    console.error("Spotify search error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
