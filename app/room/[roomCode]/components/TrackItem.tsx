import Image from "next/image";
import { Play } from "lucide-react";
import { type QueueItem } from "../stores/roomStore";

interface TrackItemProps {
  item: QueueItem;
  index: number;
  isCurrentTrack: boolean;
  isHost: boolean;
  onPlay: () => void;
  onRemove: () => void;
}

export function TrackItem({
  item,
  index,
  isCurrentTrack,
  isHost,
  onPlay,
  onRemove,
}: TrackItemProps) {
  const formatDuration = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  return (
    <div
      className={`flex items-center gap-4 bg-gray-900/50 rounded-lg p-4 hover:bg-gray-900/70 transition-colors group ${
        isCurrentTrack ? "border border-[#1DB954]/30" : ""
      }`}
    >
      <div className="text-gray-400 font-mono text-sm w-8">
        {index + 1}
      </div>
      <div className="h-12 w-12 rounded bg-gray-800 shrink-0 relative overflow-hidden">
        {item.trackData.album?.images?.[0] && (
          <Image
            src={item.trackData.album.images[0].url}
            alt={item.trackData.album.name}
            fill
            sizes="100px"
            className="object-cover"
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h3
          className={`font-medium truncate ${
            isCurrentTrack ? "text-[#1DB954]" : ""
          }`}
        >
          {item.trackData.name}
        </h3>
        <p className="text-gray-400 text-sm truncate">
          {item.trackData.artists.map((a) => a.name).join(", ")}
        </p>
      </div>
      <div className="flex items-center gap-4">
        {isHost && !isCurrentTrack && (
          <button
            onClick={onPlay}
            className="text-[#1DB954] hover:scale-110 opacity-0 group-hover:opacity-100 transition-all"
          >
            <Play className="h-4 w-4 fill-current" />
          </button>
        )}
        <div className="text-gray-400 text-sm">
          {formatDuration(item.trackData.duration_ms)}
        </div>
        {isHost && (
          <button
            onClick={onRemove}
            className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

