import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastToRoom } from "@/lib/partykit";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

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
    const { trackUri, trackData } = await req.json();

    const lastItem = await prisma.queueItem.findFirst({
      where: { roomId },
      orderBy: { position: "desc" },
    });

    const newPosition = lastItem ? lastItem.position + 10 : 10;

    const queueItem = await prisma.queueItem.create({
      data: {
        roomId,
        trackUri,
        trackData,
        addedById: session.user.id,
        position: newPosition,
      },
    });

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: { roomCode: true },
    });

    if (room) {
      await broadcastToRoom(room.roomCode, "queue-updated", {
        type: "item-added",
        item: queueItem,
      });
    }

    return NextResponse.json(queueItem);
  } catch (error) {
    console.error("Error adding to queue:", error);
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
    const { itemId, newPosition } = await req.json();

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: { hostId: true, roomCode: true },
    });

    if (!room || room.hostId !== session.user.id) {
      return NextResponse.json(
        { error: "Only the host can reorder the queue" },
        { status: 403 }
      );
    }

    const updatedItem = await prisma.queueItem.update({
      where: { id: itemId },
      data: { position: newPosition },
    });

    await broadcastToRoom(room.roomCode, "queue-updated", {
      type: "item-reordered",
      item: updatedItem,
    });

    return NextResponse.json(updatedItem);
  } catch (error) {
    console.error("Error reordering queue:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
