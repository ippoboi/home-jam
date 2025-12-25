import Image from "next/image";
import { Pause, Play, SkipForward, Volume2, VolumeX } from "lucide-react";
import { useRoomStore } from "../stores/roomStore";

interface NowPlayingProps {
  onPlayPause: () => void;
  onSkip: () => void;
  onMute: () => void;
  isHost: boolean;
}

export function NowPlaying({
  onPlayPause,
  onSkip,
  onMute,
  isHost,
}: NowPlayingProps) {
  const { room, isPlaying, progressMs, isMuted } = useRoomStore();

  if (!room?.currentTrackId) return null;

  const currentTrack = room.queue.find(
    (item) => item.trackData.id === room.currentTrackId
  )?.trackData;

  if (!currentTrack) return null;

  const formatDuration = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  return (
    <div className="bg-linear-to-br from-[#1DB954]/20 to-[#1DB954]/5 border border-[#1DB954]/30 rounded-2xl p-6 mb-8 shadow-xl">
      <div className="flex items-start gap-6">
        <div className="h-32 w-32 rounded-xl bg-gray-800 shrink-0 relative overflow-hidden shadow-2xl">
          {currentTrack.album?.images?.[0] && (
            <Image
              src={currentTrack.album.images[0].url}
              alt={currentTrack.album.name}
              fill
              sizes="128px"
              className="object-cover"
            />
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-3">
          <div>
            <p className="text-[#1DB954] text-xs font-bold uppercase tracking-wider mb-1 flex items-center gap-2">
              <span className="inline-block w-2 h-2 bg-[#1DB954] rounded-full animate-pulse"></span>
              Now Playing
            </p>
            <h3 className="text-2xl font-bold truncate mb-1">
              {currentTrack.name}
            </h3>
            <p className="text-gray-400 truncate text-sm">
              {currentTrack.artists.map((a) => a.name).join(", ")} •{" "}
              {currentTrack.album.name}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#1DB954] h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    (progressMs / currentTrack.duration_ms) * 100
                  )}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400">
              <span>{formatDuration(progressMs)}</span>
              <span>{formatDuration(currentTrack.duration_ms)}</span>
            </div>
          </div>

          {/* Controls - visible to both host and guest */}
          <div className="flex items-center gap-3">
            {isHost && (
              <>
                <button
                  onClick={onPlayPause}
                  className="bg-white text-black p-3 rounded-full hover:scale-110 transition-transform shadow-lg"
                >
                  {isPlaying ? (
                    <Pause className="h-6 w-6" />
                  ) : (
                    <Play className="h-6 w-6 fill-current" />
                  )}
                </button>
                <button
                  onClick={onSkip}
                  className="text-white hover:text-[#1DB954] transition-colors p-2 rounded-full hover:bg-white/10"
                >
                  <SkipForward className="h-6 w-6" />
                </button>
                <div className="h-6 w-px bg-gray-600 mx-1" />
              </>
            )}

            {/* Mute button for both host and guest */}
            <button
              onClick={onMute}
              className="text-gray-400 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </button>

            {!isHost && (
              <span className="text-xs text-gray-500 ml-2">(Guest)</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

