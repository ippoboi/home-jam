"use client";

import { useParams, useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useRoomStore } from "./stores/roomStore";
import { useRoomSync } from "./hooks/useRoomSync";
import { useSpotifyPlayer } from "./hooks/useSpotifyPlayer";
import { RoomHeader } from "./components/RoomHeader";
import { NowPlaying } from "./components/NowPlaying";
import { QueueList } from "./components/QueueList";
import { SearchPanel } from "./components/SearchPanel";
import { HostAudioStreamer } from "./components/HostAudioStreamer";
import { GuestAudioReceiver } from "./components/GuestAudioReceiver";

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = (params.roomCode as string).toUpperCase();

  const {
    room,
    isLoading,
    error,
    isHost,
    isPlaying,
    isSyncEnabled,
    toggleSearch,
    toggleMute,
    isMuted,
  } = useRoomStore();

  useRoomSync(roomCode);
  const { playTrack, pausePlayback, setVolume } = useSpotifyPlayer(
    isHost,
    room?.id ?? null
  );

  // Playback mutation
  const playbackMutation = useMutation({
    mutationFn: async (data: {
      action: string;
      isPlaying?: boolean;
      progressMs?: number;
      trackId?: string;
    }) => {
      const res = await fetch(`/api/rooms/${room?.id}/controls`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Control failed");
      return res.json();
    },
    onSuccess: async (_, variables) => {
      if (!isHost) return;

      if (variables.action === "play" && room?.currentTrackId) {
        const currentTrack = room.queue.find(
          (item) => item.trackData.id === room.currentTrackId
        );
        if (currentTrack) {
          await playTrack(currentTrack.trackUri, room.progressMs || 0);
        }
      } else if (variables.action === "pause") {
        await pausePlayback();
      } else if (variables.action === "skip" && room?.currentTrackId) {
        const currentTrack = room.queue.find(
          (item) => item.trackData.id === room.currentTrackId
        );
        if (currentTrack) {
          await playTrack(currentTrack.trackUri, 0);
        }
      }
    },
  });

  // Sync toggle mutation
  const syncToggleMutation = useMutation({
    mutationFn: async (isSyncEnabled: boolean) => {
      const res = await fetch(`/api/rooms/${room?.id}/controls`, {
        method: "PATCH",
        body: JSON.stringify({ isSyncEnabled }),
      });
      if (!res.ok) throw new Error("Toggle failed");
      return res.json();
    },
  });

  // Add to queue mutation
  const addToQueueMutation = useMutation({
    mutationFn: async (track: {
      uri: string;
      id: string;
      name: string;
      artists: { name: string }[];
      album: { name: string; images: { url: string }[] };
      duration_ms: number;
    }) => {
      const res = await fetch(`/api/rooms/${room?.id}/queue`, {
        method: "POST",
        body: JSON.stringify({ trackUri: track.uri, trackData: track }),
      });
      if (!res.ok) throw new Error("Failed to add to queue");
      return res.json();
    },
  });

  // Remove from queue mutation
  const removeFromQueueMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const res = await fetch(`/api/rooms/${room?.id}/queue/${itemId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to remove from queue");
      return res.json();
    },
  });

  // Delete room mutation
  const deleteRoomMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/rooms/${room?.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete room");
      return res.json();
    },
    onSuccess: () => {
      router.push("/dashboard");
    },
  });

  const handlePlayPause = () => {
    if (!isHost) return;
    playbackMutation.mutate({
      action: isPlaying ? "pause" : "play",
      isPlaying: !isPlaying,
      trackId: room?.currentTrackId || undefined,
    });
  };

  const handleSkip = () => {
    if (!isHost) return;
    playbackMutation.mutate({ action: "skip" });
  };

  const handleMute = () => {
    toggleMute();
    if (isHost) {
      setVolume(isMuted ? 0.7 : 0);
    }
    // Guest mute is handled by GuestAudioReceiver component via audio element volume
  };

  const handlePlayTrack = (trackId: string) => {
    if (!isHost) return;
    playbackMutation.mutate({
      action: "play",
      isPlaying: true,
      trackId,
      progressMs: 0,
    });
  };

  const handleToggleSync = () => {
    if (!isHost) return;
    syncToggleMutation.mutate(!isSyncEnabled);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-[#1DB954]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#1DB954] border-t-transparent" />
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Error</h1>
          <p className="text-gray-400 mb-6">{error || "Room not found"}</p>
          <button
            onClick={() => router.push("/")}
            className="bg-[#1DB954] text-black px-6 py-2 rounded-full font-medium hover:bg-[#1ed760] transition-colors"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <RoomHeader
        onDeleteRoom={() => deleteRoomMutation.mutate()}
        onToggleSync={handleToggleSync}
        isDeleting={deleteRoomMutation.isPending}
      />

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Queue Section */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Queue</h2>
              <button
                onClick={toggleSearch}
                className="flex items-center gap-2 bg-[#1DB954] text-black px-4 py-2 rounded-full font-medium hover:bg-[#1ed760] transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Track
              </button>
            </div>

            <NowPlaying
              onPlayPause={handlePlayPause}
              onSkip={handleSkip}
              onMute={handleMute}
              isHost={isHost}
            />

            <QueueList
              isHost={isHost}
              onPlayTrack={handlePlayTrack}
              onRemoveTrack={(itemId) => removeFromQueueMutation.mutate(itemId)}
            />
          </div>

          {/* Search Section */}
          <div className="space-y-6">
            <SearchPanel
              roomId={room.id}
              onAddTrack={(track) => addToQueueMutation.mutate(track)}
              isAdding={addToQueueMutation.isPending}
            />
          </div>
        </div>
      </div>

      {/* WebRTC Audio Components */}
      <HostAudioStreamer roomCode={roomCode} isHost={isHost} />
      <GuestAudioReceiver roomCode={roomCode} isHost={isHost} />
    </div>
  );
}
