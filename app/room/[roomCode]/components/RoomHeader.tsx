import { LogOut, Music, Users } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useRoomStore } from "../stores/roomStore";
import { useRouter } from "next/navigation";

interface RoomHeaderProps {
  onDeleteRoom: () => void;
  onToggleSync: () => void;
  isDeleting: boolean;
}

export function RoomHeader({
  onDeleteRoom,
  onToggleSync,
  isDeleting,
}: RoomHeaderProps) {
  const router = useRouter();
  const { room, isHost, spotifyNeedsReauth, spotifyAuthError } = useRoomStore();

  const handleLogout = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/");
        },
      },
    });
  };

  if (!room) return null;

  return (
    <nav className="flex items-center justify-between p-6 border-b border-gray-800">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Music className="h-8 w-8 text-[#1DB954]" />
          <span className="text-2xl font-bold tracking-tighter">JamSync</span>
        </div>
        <div className="bg-gray-800 px-3 py-1 rounded-full">
          <span className="font-mono text-sm">{room.roomCode}</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {isHost && spotifyNeedsReauth && (
          <button
            onClick={() => {
              // Better Auth OAuth docs: linkSocial can be used to request additional scopes.
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              (authClient as any).linkSocial?.({
                provider: "spotify",
                scopes: [
                  "user-read-email",
                  "user-read-private",
                  "user-read-playback-state",
                  "user-modify-playback-state",
                  "user-read-currently-playing",
                  "streaming",
                ],
              });
            }}
            className="rounded-full bg-yellow-500/20 border border-yellow-500/40 px-3 py-1 text-xs font-medium text-yellow-300 hover:bg-yellow-500/30 transition-colors"
            title={spotifyAuthError ?? "Spotify needs re-authorization"}
          >
            Re-authorize Spotify
          </button>
        )}
        {isHost && (
          <div className="flex items-center gap-2 mr-4 border-r border-gray-800 pr-4">
            <span className="text-xs text-gray-400 font-medium">
              SYNC MODE
            </span>
            <button
              onClick={onToggleSync}
              className={`w-10 h-5 rounded-full transition-colors relative ${
                room.isSyncEnabled ? "bg-[#1DB954]" : "bg-gray-700"
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${
                  room.isSyncEnabled ? "translate-x-5" : ""
                }`}
              />
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 text-sm">
          <Users className="h-4 w-4" />
          <span>{isHost ? "Host" : "Guest"}</span>
        </div>
        {isHost ? (
          <button
            onClick={() => {
              if (
                confirm(
                  "Are you sure you want to end this session? All guests will be disconnected."
                )
              ) {
                onDeleteRoom();
              }
            }}
            disabled={isDeleting}
            className="flex items-center gap-2 rounded-full border border-red-700 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-900/20 transition-colors disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            End Session
          </button>
        ) : (
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-full border border-gray-700 px-4 py-2 text-sm font-medium hover:bg-gray-900 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Leave
          </button>
        )}
      </div>
    </nav>
  );
}

