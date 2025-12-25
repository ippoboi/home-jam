import PartySocket from "partysocket";

// Use a non-public env var if provided (server-to-server), otherwise fall back to the public host.
// In dev, PartyKit defaults to localhost:1999.
const PARTYKIT_HOST =
  process.env.PARTYKIT_HOST ||
  process.env.NEXT_PUBLIC_PARTYKIT_HOST ||
  "localhost:1999";

export async function broadcastToRoom(
  roomCode: string,
  type: string,
  data: Record<string, unknown>
) {
  try {
    // PartyKit docs recommend using PartySocket.fetch for HTTP requests to a party
    // (it targets /parties/main/:roomId under the hood).
    await PartySocket.fetch(
      { host: PARTYKIT_HOST, room: roomCode },
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, data }),
      }
    );
  } catch (error) {
    console.error(`Failed to broadcast to room ${roomCode}:`, error);
  }
}
