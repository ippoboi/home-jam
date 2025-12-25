import { create } from "zustand";

export interface Track {
  id: string;
  name: string;
  artists: { name: string }[];
  album: { name: string; images: { url: string }[] };
  uri: string;
  duration_ms: number;
}

export interface QueueItem {
  id: string;
  trackUri: string;
  trackData: Track;
  addedById: string;
  position: number;
}

export interface Room {
  id: string;
  hostId: string;
  roomCode: string;
  currentTrackId?: string | null;
  isPlaying: boolean;
  progressMs: number;
  lastSyncAt: Date;
  isSyncEnabled: boolean;
  queue: QueueItem[];
}

interface RoomStore {
  // Room data
  room: Room | null;
  isLoading: boolean;
  error: string | null;

  // User state
  isHost: boolean;
  userId: string | null;

  // Playback state
  isPlaying: boolean;
  progressMs: number;
  currentTrackId: string | null;
  isSyncEnabled: boolean;

  // Spotify SDK state (host only)
  spotifyDeviceId: string | null;
  spotifyPlayerReady: boolean;
  spotifyDeviceActive: boolean;
  spotifyNeedsReauth: boolean;
  spotifyAuthError: string | null;

  // WebRTC state
  isAudioStreamActive: boolean;
  audioStreamError: string | null;

  // UI state
  showSearch: boolean;
  isMuted: boolean;
  searchQuery: string;

  // Actions
  setRoom: (room: Room | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setIsHost: (isHost: boolean) => void;
  setUserId: (userId: string | null) => void;
  updatePlaybackState: (state: {
    isPlaying?: boolean;
    progressMs?: number;
    currentTrackId?: string | null;
  }) => void;
  setIsSyncEnabled: (enabled: boolean) => void;
  setSpotifyDevice: (deviceId: string | null) => void;
  setSpotifyPlayerReady: (ready: boolean) => void;
  setSpotifyDeviceActive: (active: boolean) => void;
  setSpotifyNeedsReauth: (needsReauth: boolean) => void;
  setSpotifyAuthError: (error: string | null) => void;
  setIsAudioStreamActive: (active: boolean) => void;
  setAudioStreamError: (error: string | null) => void;
  toggleSearch: () => void;
  setSearchQuery: (query: string) => void;
  toggleMute: () => void;
}

export const useRoomStore = create<RoomStore>((set) => ({
  // Initial state
  room: null,
  isLoading: false,
  error: null,
  isHost: false,
  userId: null,
  isPlaying: false,
  progressMs: 0,
  currentTrackId: null,
  isSyncEnabled: false,
  spotifyDeviceId: null,
  spotifyPlayerReady: false,
  spotifyDeviceActive: false,
  spotifyNeedsReauth: false,
  spotifyAuthError: null,
  isAudioStreamActive: false,
  audioStreamError: null,
  showSearch: false,
  isMuted: false,
  searchQuery: "",

  // Actions
  setRoom: (room) =>
    set((state) => ({
      room,
      isPlaying: room?.isPlaying ?? state.isPlaying,
      progressMs: room?.progressMs ?? state.progressMs,
      currentTrackId: room?.currentTrackId ?? state.currentTrackId,
      isSyncEnabled: room?.isSyncEnabled ?? state.isSyncEnabled,
      isHost: room ? state.userId === room.hostId : state.isHost,
    })),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setIsHost: (isHost) => set({ isHost }),
  setUserId: (userId) =>
    set((state) => ({
      userId,
      isHost: state.room ? userId === state.room.hostId : false,
    })),
  updatePlaybackState: (state) =>
    set((current) => ({
      isPlaying: state.isPlaying ?? current.isPlaying,
      progressMs: state.progressMs ?? current.progressMs,
      currentTrackId: state.currentTrackId ?? current.currentTrackId,
    })),
  setIsSyncEnabled: (isSyncEnabled) => set({ isSyncEnabled }),
  setSpotifyDevice: (spotifyDeviceId) => set({ spotifyDeviceId }),
  setSpotifyPlayerReady: (spotifyPlayerReady) => set({ spotifyPlayerReady }),
  setSpotifyDeviceActive: (spotifyDeviceActive) => set({ spotifyDeviceActive }),
  setSpotifyNeedsReauth: (spotifyNeedsReauth) => set({ spotifyNeedsReauth }),
  setSpotifyAuthError: (spotifyAuthError) => set({ spotifyAuthError }),
  setIsAudioStreamActive: (isAudioStreamActive) => set({ isAudioStreamActive }),
  setAudioStreamError: (audioStreamError) => set({ audioStreamError }),
  toggleSearch: () => set((state) => ({ showSearch: !state.showSearch })),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
}));
