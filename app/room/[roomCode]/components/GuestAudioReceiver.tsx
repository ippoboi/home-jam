import { useWebRTCGuest } from "../hooks/useWebRTCGuest";
import { useRoomStore } from "../stores/roomStore";
import { useEffect } from "react";

interface GuestAudioReceiverProps {
  roomCode: string;
  isHost: boolean;
}

export function GuestAudioReceiver({
  roomCode,
  isHost,
}: GuestAudioReceiverProps) {
  const { userId, isMuted } = useRoomStore();
  const { requestConnection, audioElementRef, isConnected } = useWebRTCGuest(
    roomCode,
    isHost,
    userId
  );
  const { isAudioStreamActive, audioStreamError, isSyncEnabled } =
    useRoomStore();

  // Handle mute/unmute for audio element
  useEffect(() => {
    if (audioElementRef.current) {
      audioElementRef.current.volume = isMuted ? 0 : 1;
    }
  }, [isMuted, audioElementRef]);

  // Auto-request connection when sync is enabled
  useEffect(() => {
    if (!isHost && isSyncEnabled && !isConnected && userId) {
      // Small delay to ensure socket is ready
      const timer = setTimeout(() => {
        requestConnection();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isHost, isSyncEnabled, isConnected, userId, requestConnection]);

  if (isHost) return null;

  return (
    <>
      <audio ref={audioElementRef} autoPlay />
      {isSyncEnabled && (
        <div className="fixed bottom-6 left-6 z-50 bg-gray-900 border border-gray-700 rounded-lg p-4 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="text-xs text-gray-400 font-medium mb-1">
                Audio Connection
              </p>
              {isConnected ? (
                <p className="text-sm text-[#1DB954]">Connected</p>
              ) : (
                <p className="text-sm text-gray-400">Connecting...</p>
              )}
              {audioStreamError && (
                <p className="text-xs text-red-400 mt-1">{audioStreamError}</p>
              )}
            </div>
            {!isConnected && (
              <button
                onClick={requestConnection}
                className="bg-[#1DB954] text-black px-4 py-2 rounded-full text-sm font-medium hover:bg-[#1ed760] transition-colors"
              >
                Connect
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

