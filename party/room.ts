import type * as Party from "partykit/server";

type Message =
  | { type: "queue-updated"; data: { action: string } }
  | {
      type: "playback-sync";
      data: { isPlaying: boolean; progressMs: number; trackId: string };
    }
  | { type: "sync-toggled"; data: { isSyncEnabled: boolean } }
  | { type: "room-deleted"; data: { message: string } }
  | {
      type: "webrtc-offer";
      data: { targetId: string; sdp: RTCSessionDescriptionInit };
    }
  | {
      type: "webrtc-answer";
      data: { targetId: string; sdp: RTCSessionDescriptionInit };
    }
  | {
      type: "webrtc-ice";
      data: { targetId: string; candidate: RTCIceCandidateInit };
    }
  | { type: "webrtc-request"; data: { guestId: string } };

export default class RoomServer implements Party.Server {
  constructor(readonly room: Party.Room) {}

  onConnect(conn: Party.Connection) {
    console.log(`Client ${conn.id} connected to room ${this.room.id}`);
  }

  onMessage(message: string, sender: Party.Connection) {
    console.log("[PartyKit] onMessage", {
      roomId: this.room.id,
      sender: sender.id,
      messagePreview:
        typeof message === "string" ? message.slice(0, 200) : message,
    });
    // Broadcast to all other clients
    this.room.broadcast(message, [sender.id]);
  }

  // HTTP endpoint for API routes to trigger broadcasts
  async onRequest(request: Party.Request) {
    console.log("[PartyKit] onRequest", {
      roomId: this.room.id,
      method: request.method,
      url: request.url,
    });
    if (request.method === "POST") {
      const body = (await request.json()) as Message;
      console.log("[PartyKit] broadcast", body);
      this.room.broadcast(JSON.stringify(body));
      return new Response("OK", { status: 200 });
    }
    return new Response("Method not allowed", { status: 405 });
  }

  onClose(conn: Party.Connection) {
    console.log(`Client ${conn.id} disconnected from room ${this.room.id}`);
  }
}

RoomServer satisfies Party.Worker;
