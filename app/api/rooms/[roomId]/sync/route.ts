import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastToRoom } from "@/lib/partykit";
import { SpotifyApi, type AccessToken } from "@spotify/web-api-ts-sdk";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await params;
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: { hostId: true, roomCode: true, isSyncEnabled: true },
    });

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Only host can poll playback state
    if (room.hostId !== session.user.id) {
      return NextResponse.json(
        { error: "Only the host can poll playback state" },
        { status: 403 }
      );
    }

    // Only poll if sync is enabled
    if (!room.isSyncEnabled) {
      return NextResponse.json({ syncEnabled: false });
    }

    // Get host's Spotify token
    const account = await prisma.account.findFirst({
      where: {
        userId: room.hostId,
        providerId: "spotify",
      },
      select: {
        accessToken: true,
        refreshToken: true,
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
      refresh_token: account.refreshToken || "",
    };

    const api = SpotifyApi.withAccessToken(
      process.env.SPOTIFY_CLIENT_ID!,
      token
    );

    // Get current playback state
    const playbackState = await api.player.getPlaybackState();

    if (!playbackState || !playbackState.item) {
      // No active playback
      return NextResponse.json({ syncEnabled: true, noPlayback: true });
    }

    const trackId = playbackState.item.id;
    const isPlaying = playbackState.is_playing;
    const progressMs = playbackState.progress_ms || 0;

    // Update room state in DB
    const updatedRoom = await prisma.room.update({
      where: { id: roomId },
      data: {
        isPlaying,
        progressMs,
        currentTrackId: trackId,
        lastSyncAt: new Date(),
        lastSyncedPosition: progressMs,
      },
    });

    // Broadcast sync event to all room members
    await broadcastToRoom(room.roomCode, "playback-sync", {
      isPlaying: updatedRoom.isPlaying,
      progressMs: updatedRoom.progressMs,
      trackId: updatedRoom.currentTrackId,
      timestamp: Date.now(),
    });

    return NextResponse.json({
      syncEnabled: true,
      isPlaying,
      progressMs,
      trackId,
    });
  } catch (error) {
    console.error("Sync polling error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
