import { useWebRTCHost } from "../hooks/useWebRTCHost";
import { useRoomStore } from "../stores/roomStore";

interface HostAudioStreamerProps {
  roomCode: string;
  isHost: boolean;
}

export function HostAudioStreamer({
  roomCode,
  isHost,
}: HostAudioStreamerProps) {
  const { startStreaming, stopStreaming, isStreaming } = useWebRTCHost(
    roomCode,
    isHost
  );
  const { isAudioStreamActive, audioStreamError } = useRoomStore();

  if (!isHost) return null;

  return (
    <div className="fixed bottom-6 left-6 z-50 bg-gray-900 border border-gray-700 rounded-lg p-4 shadow-2xl">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-xs text-gray-400 font-medium mb-1">
            Audio Streaming
          </p>
          {isStreaming ? (
            <p className="text-sm text-[#1DB954]">Streaming active</p>
          ) : (
            <p className="text-sm text-gray-400">Not streaming</p>
          )}
          {audioStreamError && (
            <p className="text-xs text-red-400 mt-1">{audioStreamError}</p>
          )}
        </div>
        {!isStreaming ? (
          <button
            onClick={startStreaming}
            className="bg-[#1DB954] text-black px-4 py-2 rounded-full text-sm font-medium hover:bg-[#1ed760] transition-colors"
          >
            Start Streaming
          </button>
        ) : (
          <button
            onClick={stopStreaming}
            className="bg-red-600 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-red-700 transition-colors"
          >
            Stop Streaming
          </button>
        )}
      </div>
      {!isStreaming && !audioStreamError && (
        <p className="text-xs text-gray-500 mt-2 max-w-xs">
          💡 When prompted, select &quot;Chrome Tab&quot; and check &quot;Share
          tab audio&quot;
        </p>
      )}
      {isStreaming && (
        <p className="text-xs text-gray-500 mt-2">
          🎵 Audio is being streamed to guests
        </p>
      )}
    </div>
  );
}
