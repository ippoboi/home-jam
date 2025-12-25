import Image from "next/image";
import { Plus, RefreshCw, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useRoomStore, type Track } from "../stores/roomStore";

interface SearchPanelProps {
  roomId: string;
  onAddTrack: (track: Track) => void;
  isAdding: boolean;
}

export function SearchPanel({
  roomId,
  onAddTrack,
  isAdding,
}: SearchPanelProps) {
  const { searchQuery, setSearchQuery, showSearch, toggleSearch } =
    useRoomStore();

  const {
    data: searchResults = [],
    isFetching: isSearching,
    refetch: executeSearch,
  } = useQuery<Track[]>({
    queryKey: ["spotify-search", searchQuery, roomId],
    queryFn: async () => {
      const res = await fetch(
        `/api/spotify/search?q=${encodeURIComponent(searchQuery)}&roomId=${roomId}`
      );
      if (!res.ok) throw new Error("Search failed");
      return res.json();
    },
    enabled: false,
  });

  const formatDuration = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  if (!showSearch) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Search Music</h2>
        <button
          onClick={toggleSearch}
          className="text-gray-400 hover:text-white"
        >
          ✕
        </button>
      </div>

      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && executeSearch()}
            placeholder="Search for tracks..."
            className="w-full pl-10 pr-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:border-[#1DB954] focus:outline-none focus:ring-1 focus:ring-[#1DB954]"
          />
        </div>
        <button
          onClick={() => executeSearch()}
          disabled={isSearching || !searchQuery.trim()}
          className="bg-[#1DB954] text-black px-6 py-3 rounded-lg font-medium hover:bg-[#1ed760] transition-colors disabled:opacity-50"
        >
          {isSearching ? (
            <RefreshCw className="h-5 w-5 animate-spin" />
          ) : (
            "Search"
          )}
        </button>
      </div>

      {searchResults.length > 0 && (
        <div className="space-y-3 max-h-96 overflow-y-auto mt-4">
          {searchResults.map((track) => (
            <div
              key={track.id}
              className="flex items-center gap-4 bg-gray-900/50 rounded-lg p-4 hover:bg-gray-900/70 transition-colors"
            >
              <div className="h-12 w-12 rounded bg-gray-800 shrink-0 relative overflow-hidden">
                {track.album?.images?.[0] && (
                  <Image
                    src={track.album.images[0].url}
                    alt={track.album.name}
                    fill
                    sizes="100px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium truncate">{track.name}</h3>
                <p className="text-gray-400 text-sm truncate">
                  {track.artists.map((a) => a.name).join(", ")}
                </p>
              </div>
              <div className="text-gray-400 text-sm">
                {formatDuration(track.duration_ms)}
              </div>
              <button
                onClick={() => onAddTrack(track)}
                disabled={isAdding}
                className="bg-[#1DB954] text-black p-2 rounded-full hover:bg-[#1ed760] transition-colors disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

