import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastToRoom } from "@/lib/partykit";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

interface TrackData {
  id: string;
  name: string;
  artists: { name: string }[];
  album: { name: string; images: { url: string }[] };
  uri: string;
  duration_ms: number;
}

export async function POST(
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
    const { action, progressMs, isPlaying, trackId } = await req.json();

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: { hostId: true, roomCode: true, currentTrackId: true },
    });

    if (!room || room.hostId !== session.user.id) {
      return NextResponse.json(
        { error: "Only the host can control playback" },
        { status: 403 }
      );
    }

    let nextTrackId = trackId;
    let nextProgressMs = progressMs;

    // Handle skip action - advance to next track
    if (action === "skip") {
      const queue = await prisma.queueItem.findMany({
        where: { roomId },
        orderBy: { position: "asc" },
      });

      if (queue.length > 0) {
        const currentIndex = queue.findIndex(
          (item) =>
            item.trackData &&
            (item.trackData as unknown as TrackData).id === room.currentTrackId
        );

        // If current track is found and there's a next track
        if (currentIndex >= 0 && currentIndex < queue.length - 1) {
          const nextTrack = queue[currentIndex + 1];
          nextTrackId = (nextTrack.trackData as unknown as TrackData).id;
        } else if (currentIndex === queue.length - 1) {
          // If we're at the last track, loop back to first
          nextTrackId = (queue[0].trackData as unknown as TrackData).id;
        } else {
          // Current track not in queue, start with first track
          nextTrackId = (queue[0].trackData as unknown as TrackData).id;
        }
      }

      nextProgressMs = 0; // Reset progress when skipping
    }

    // Update room state in DB
    const updatedRoom = await prisma.room.update({
      where: { id: roomId },
      data: {
        isPlaying: isPlaying !== undefined ? isPlaying : undefined,
        progressMs: nextProgressMs !== undefined ? nextProgressMs : undefined,
        currentTrackId: nextTrackId !== undefined ? nextTrackId : undefined,
        lastSyncAt: new Date(),
      },
    });

    // Broadcast sync event to all room members
    await broadcastToRoom(room.roomCode, "playback-sync", {
      action,
      isPlaying: updatedRoom.isPlaying,
      progressMs: updatedRoom.progressMs,
      trackId: updatedRoom.currentTrackId,
      timestamp: Date.now(),
    });

    // If action is a Spotify control, we would call Spotify API here
    // For now, we assume the frontend host client handles the actual Spotify playback
    // and this API just broadcasts the state to guests.

    return NextResponse.json({ success: true, room: updatedRoom });
  } catch (error) {
    console.error("Host control error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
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
    const { isSyncEnabled } = await req.json();

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: { hostId: true, roomCode: true },
    });

    if (!room || room.hostId !== session.user.id) {
      return NextResponse.json(
        { error: "Only the host can toggle sync" },
        { status: 403 }
      );
    }

    const updatedRoom = await prisma.room.update({
      where: { id: roomId },
      data: { isSyncEnabled },
    });

    // Broadcast sync toggle
    await broadcastToRoom(room.roomCode, "sync-toggled", {
      isSyncEnabled: updatedRoom.isSyncEnabled,
    });

    return NextResponse.json(updatedRoom);
  } catch (error) {
    console.error("Sync toggle error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
