import { useQuery, useQueryClient } from "@tanstack/react-query";
import usePartySocket from "partysocket/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { authClient } from "@/lib/auth-client";
import { useRoomStore, type Room } from "../stores/roomStore";

export function useRoomSync(roomCode: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    room,
    setRoom,
    setLoading,
    setError,
    setUserId,
    updatePlaybackState,
    setIsSyncEnabled,
    userId,
  } = useRoomStore();

  const { data: session } = authClient.useSession();

  // Fetch Room Data
  const {
    data: roomData,
    error: roomError,
    isLoading: isRoomLoading,
  } = useQuery<Room>({
    queryKey: ["room", roomCode],
    queryFn: async () => {
      const res = await fetch(`/api/rooms/${roomCode}`);
      if (!res.ok) throw new Error("Room not found");
      return res.json();
    },
    enabled: !!session,
  });

  // Update store when room data changes
  useEffect(() => {
    if (roomData) {
      setRoom(roomData);
    }
  }, [roomData, setRoom]);

  useEffect(() => {
    setLoading(isRoomLoading);
  }, [isRoomLoading, setLoading]);

  useEffect(() => {
    if (roomError) {
      setError((roomError as Error).message);
    }
  }, [roomError, setError]);

  useEffect(() => {
    if (session?.user?.id) {
      setUserId(session.user.id);
    }
  }, [session?.user?.id, setUserId]);

  // PartyKit WebSocket Connection
  usePartySocket({
    host: process.env.NEXT_PUBLIC_PARTYKIT_HOST || "localhost:1999",
    room: roomCode,
    onOpen() {
      console.log("[PartySocket] open", { roomCode });
    },
    onClose() {
      console.log("[PartySocket] close", { roomCode });
    },
    onError(e) {
      console.log("[PartySocket] error", { roomCode, e });
    },
    onMessage(event) {
      console.log("[PartySocket] message raw", event.data);
      const message = JSON.parse(event.data) as {
        type: string;
        data: Record<string, unknown>;
      };

      if (message.type === "queue-updated") {
        queryClient.invalidateQueries({ queryKey: ["room", roomCode] });
      } else if (message.type === "playback-sync") {
        const data = message.data as {
          isPlaying: boolean;
          progressMs: number;
          trackId: string;
        };
        updatePlaybackState({
          isPlaying: data.isPlaying,
          progressMs: data.progressMs,
          currentTrackId: data.trackId,
        });
        queryClient.setQueryData(
          ["room", roomCode],
          (prev: Room | undefined) => {
            if (!prev) return prev;
            return {
              ...prev,
              isPlaying: data.isPlaying,
              progressMs: data.progressMs,
              currentTrackId: data.trackId,
            };
          }
        );
      } else if (message.type === "sync-toggled") {
        const data = message.data as { isSyncEnabled: boolean };
        setIsSyncEnabled(data.isSyncEnabled);
        queryClient.setQueryData(
          ["room", roomCode],
          (prev: Room | undefined) => {
            if (!prev) return prev;
            return {
              ...prev,
              isSyncEnabled: data.isSyncEnabled,
            };
          }
        );
      } else if (message.type === "room-deleted") {
        router.push("/");
      }
    },
  });

  // Host Playback Polling (every 3 seconds when sync is enabled)
  useEffect(() => {
    if (!room || !userId) return;
    const isHost = userId === room.hostId;
    if (!isHost || !room.isSyncEnabled) return;

    const pollPlayback = async () => {
      try {
        await fetch(`/api/rooms/${room.id}/sync`);
      } catch (error) {
        console.error("Playback polling error:", error);
      }
    };

    pollPlayback();
    const interval = setInterval(pollPlayback, 3000);

    return () => clearInterval(interval);
  }, [room?.id, room?.isSyncEnabled, userId, room?.hostId, room]);

  return {
    room,
    isLoading: isRoomLoading,
    error: roomError,
    session,
  };
}
