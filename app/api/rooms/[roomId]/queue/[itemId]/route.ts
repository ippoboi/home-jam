import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastToRoom } from "@/lib/partykit";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ roomId: string; itemId: string }> }
) {
  const { roomId, itemId } = await params;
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

    if (!room || room.hostId !== session.user.id) {
      return NextResponse.json(
        { error: "Only the host can remove items from the queue" },
        { status: 403 }
      );
    }

    const removedItem = await prisma.queueItem.delete({
      where: { id: itemId },
    });

    await broadcastToRoom(room.roomCode, "queue-updated", {
      type: "item-removed",
      itemId: itemId,
    });

    return NextResponse.json({ success: true, removedItem });
  } catch (error) {
    console.error("Error removing from queue:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
