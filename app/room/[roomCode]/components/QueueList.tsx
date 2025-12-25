import { Music } from "lucide-react";
import { useRoomStore } from "../stores/roomStore";
import { TrackItem } from "./TrackItem";

interface QueueListProps {
  isHost: boolean;
  onPlayTrack: (trackId: string) => void;
  onRemoveTrack: (itemId: string) => void;
}

export function QueueList({
  isHost,
  onPlayTrack,
  onRemoveTrack,
}: QueueListProps) {
  const { room, currentTrackId } = useRoomStore();

  if (!room) return null;

  if (room.queue.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Music className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>No tracks in queue yet</p>
        <p className="text-sm">Add some music to get started!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {room.queue.map((item, index) => (
        <TrackItem
          key={item.id}
          item={item}
          index={index}
          isCurrentTrack={item.trackData.id === currentTrackId}
          isHost={isHost}
          onPlay={() => onPlayTrack(item.trackData.id)}
          onRemove={() => onRemoveTrack(item.id)}
        />
      ))}
    </div>
  );
}

