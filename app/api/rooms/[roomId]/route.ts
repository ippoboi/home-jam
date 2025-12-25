import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastToRoom } from "@/lib/partykit";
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
    // We try to find by code first (standard for joining), then by ID
    const room = await prisma.room.findFirst({
      where: {
        OR: [{ roomCode: roomId.toUpperCase() }, { id: roomId }],
      },
      include: {
        queue: {
          orderBy: { position: "asc" },
        },
      },
    });

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    return NextResponse.json(room);
  } catch (error) {
    console.error("Error fetching room:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
      select: { hostId: true, roomCode: true },
    });

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    if (room.hostId !== session.user.id) {
      return NextResponse.json(
        { error: "Only the host can delete the room" },
        { status: 403 }
      );
    }

    // Delete all queue items first (cascade should handle this, but being explicit)
    await prisma.queueItem.deleteMany({
      where: { roomId },
    });

    // Delete the room
    await prisma.room.delete({
      where: { id: roomId },
    });

    // Notify all room members that the room was deleted
    await broadcastToRoom(room.roomCode, "room-deleted", {
      message: "The host has ended this session",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting room:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
