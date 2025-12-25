import { useCallback, useEffect, useRef } from "react";
import { useRoomStore } from "../stores/roomStore";

// Spotify Web Playback SDK types
interface SpotifyPlayer {
  connect(): Promise<boolean>;
  disconnect(): void;
  addListener(
    event: string,
    callback: (
      data:
        | { device_id?: string; message?: string }
        | SpotifyPlaybackState
        | null
    ) => void
  ): boolean;
  removeListener(event: string): boolean;
  getCurrentState(): Promise<SpotifyPlaybackState | null>;
  setVolume(volume: number): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  togglePlay(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  previousTrack(): Promise<void>;
  nextTrack(): Promise<void>;
  activateElement?: () => Promise<void>;
}

interface SpotifyPlaybackState {
  paused: boolean;
  position: number;
  duration: number;
  track_window: {
    current_track: {
      id: string;
      uri: string;
      name: string;
      artists: { name: string }[];
    };
  };
}

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady?: () => void;
    Spotify?: {
      Player: new (options: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume?: number;
      }) => SpotifyPlayer;
    };
  }
}

const getSpotifyAccessToken = async (): Promise<string | null> => {
  try {
    const res = await fetch("/api/spotify/token");
    if (!res.ok) {
      const text = await res.text();
      console.error("[SpotifySDK] token endpoint failed", res.status, text);
      return null;
    }
    const data = (await res.json()) as { accessToken?: string };
    return data.accessToken ?? null;
  } catch (e) {
    console.error("[SpotifySDK] token endpoint error", e);
    return null;
  }
};

const transferPlaybackToWebPlayer = async (
  deviceId: string
): Promise<boolean> => {
  try {
    const token = await getSpotifyAccessToken();
    if (!token) return false;

    const res = await fetch("https://api.spotify.com/v1/me/player", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        device_ids: [deviceId],
        play: false,
      }),
    });

    if (res.ok || res.status === 204) {
      console.log("[SpotifySDK] Transfer playback OK", { deviceId });
      return true;
    } else {
      const text = await res.text();
      console.error(
        "[SpotifySDK] Transfer playback failed",
        res.status,
        text
      );
      return false;
    }
  } catch (e) {
    console.error("[SpotifySDK] Transfer playback error", e);
    return false;
  }
};

export function useSpotifyPlayer(isHost: boolean, roomId: string | null) {
  const spotifyPlayerRef = useRef<SpotifyPlayer | null>(null);
  const spotifyInitRef = useRef(false);
  const {
    spotifyDeviceId,
    setSpotifyDevice,
    setSpotifyPlayerReady,
    setSpotifyDeviceActive,
    setSpotifyNeedsReauth,
    setSpotifyAuthError,
    room,
  } = useRoomStore();

  // Spotify Web Playback SDK initialization (host only)
  useEffect(() => {
    if (!isHost || !roomId) return;
    if (spotifyInitRef.current && spotifyPlayerRef.current) {
      console.log(
        "[SpotifySDK] Already initialized with active player, skipping re-init"
      );
      return;
    }
    spotifyInitRef.current = true;

    console.log("[SpotifySDK] Loading for host...");

    const initializePlayer = () => {
      console.log("[SpotifySDK] SDK ready, initializing player...");

      const player = new window.Spotify!.Player({
        name: "JamSync Web Player",
        getOAuthToken: (cb: (token: string) => void) => {
          void getSpotifyAccessToken().then((token) => {
            if (!token) {
              console.error("[SpotifySDK] No valid access token available");
              return;
            }
            cb(token);
          });
        },
        volume: 0.5,
      });

      spotifyPlayerRef.current = player;

      player.addListener("ready", (data) => {
        const readyData = data as { device_id: string };
        console.log("[SpotifySDK] Ready with Device ID:", readyData.device_id);
        setSpotifyDevice(readyData.device_id);
        setSpotifyPlayerReady(true);
        setSpotifyDeviceActive(false);
        void transferPlaybackToWebPlayer(readyData.device_id).then((success) => {
          if (success) {
            setSpotifyDeviceActive(true);
          }
        });
      });

      player.addListener("not_ready", (data) => {
        const notReadyData = data as { device_id: string };
        console.log(
          "[SpotifySDK] Device ID has gone offline:",
          notReadyData.device_id
        );
        setSpotifyPlayerReady(false);
        setSpotifyDeviceActive(false);
      });

      player.addListener("initialization_error", (data) => {
        const errorData = data as { message: string };
        console.error("[SpotifySDK] Initialization error:", errorData.message);
      });

      player.addListener("authentication_error", (data) => {
        const errorData = data as { message: string };
        console.error("[SpotifySDK] Authentication error:", errorData.message);
        setSpotifyAuthError(errorData.message);
        if (
          typeof errorData.message === "string" &&
          errorData.message.toLowerCase().includes("invalid token scopes")
        ) {
          setSpotifyNeedsReauth(true);
        }
      });

      player.addListener("account_error", (data) => {
        const errorData = data as { message: string };
        console.error(
          "[SpotifySDK] Account error (Premium required):",
          errorData.message
        );
      });

      player.addListener("playback_error", (data) => {
        const errorData = data as { message: string };
        console.error("[SpotifySDK] Playback error:", errorData.message);
      });

      player.addListener("player_state_changed", (data) => {
        const state = data as SpotifyPlaybackState | null;
        if (!state || !state.track_window) return;
        console.log("[SpotifySDK] State changed:", {
          paused: state.paused,
          position: state.position,
          trackUri: state.track_window.current_track.uri,
        });
      });

      player.connect().then((success) => {
        if (success) {
          console.log("[SpotifySDK] Connected successfully");
        } else {
          console.error("[SpotifySDK] Failed to connect");
        }
      });
    };

    if (window.Spotify) {
      console.log("[SpotifySDK] SDK already loaded, initializing immediately");
      initializePlayer();
    } else {
      const existing = document.getElementById("spotify-player-sdk");
      if (!existing) {
        const script = document.createElement("script");
        script.id = "spotify-player-sdk";
        script.src = "https://sdk.scdn.co/spotify-player.js";
        script.async = true;
        document.body.appendChild(script);
      }

      window.onSpotifyWebPlaybackSDKReady = initializePlayer;
    }

    return () => {
      const p = spotifyPlayerRef.current;
      if (p) {
        console.log("[SpotifySDK] Component unmounting, disconnecting player");
        p.disconnect();
        spotifyPlayerRef.current = null;
        spotifyInitRef.current = false;
      }
    };
  }, [isHost, roomId, setSpotifyDevice, setSpotifyPlayerReady, setSpotifyDeviceActive, setSpotifyNeedsReauth, setSpotifyAuthError]);

  const playTrack = useCallback(
    async (trackUri: string, positionMs = 0) => {
      console.log("[SpotifySDK] playTrackOnSpotify called", {
        trackUri,
        positionMs,
        spotifyDeviceId,
        playerExists: !!spotifyPlayerRef.current,
      });

      if (!spotifyDeviceId) {
        console.error("[SpotifySDK] No device ID available");
        return;
      }

      if (!spotifyPlayerRef.current) {
        console.error("[SpotifySDK] Player instance not available");
        return;
      }

      try {
        console.log("[SpotifySDK] Ensuring device is active...");
        await transferPlaybackToWebPlayer(spotifyDeviceId);
        await new Promise((resolve) => setTimeout(resolve, 500));

        const accessToken = await getSpotifyAccessToken();
        if (!accessToken) {
          console.error("[SpotifySDK] No access token for playback");
          return;
        }

        console.log("[SpotifySDK] Calling Spotify API play endpoint", {
          deviceId: spotifyDeviceId,
          trackUri,
          positionMs,
        });

        const response = await fetch(
          `https://api.spotify.com/v1/me/player/play?device_id=${spotifyDeviceId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              uris: [trackUri],
              position_ms: positionMs,
            }),
          }
        );

        console.log("[SpotifySDK] Spotify API response", {
          status: response.status,
          statusText: response.statusText,
          ok: response.ok,
        });

        if (response.ok || response.status === 204) {
          console.log("[SpotifySDK] ✅ Playback started successfully:", trackUri);
          setSpotifyDeviceActive(true);
        } else {
          const errorText = await response.text();
          console.error(
            "[SpotifySDK] ❌ Playback error:",
            response.status,
            errorText
          );

          if (response.status === 404 || response.status === 502) {
            console.log(
              `[SpotifySDK] Playback failed (${response.status}), retrying after transfer...`
            );
            await transferPlaybackToWebPlayer(spotifyDeviceId);
            await new Promise((resolve) => setTimeout(resolve, 1000));

            const retryResponse = await fetch(
              `https://api.spotify.com/v1/me/player/play?device_id=${spotifyDeviceId}`,
              {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify({
                  uris: [trackUri],
                  position_ms: positionMs,
                }),
              }
            );

            if (retryResponse.ok || retryResponse.status === 204) {
              console.log("[SpotifySDK] ✅ Playback started on retry");
              setSpotifyDeviceActive(true);
            } else {
              console.error(
                "[SpotifySDK] ❌ Retry also failed:",
                await retryResponse.text()
              );
            }
          }
        }
      } catch (error) {
        console.error("[SpotifySDK] Failed to start playback:", error);
      }
    },
    [spotifyDeviceId, setSpotifyDeviceActive]
  );

  const pausePlayback = useCallback(async () => {
    if (spotifyPlayerRef.current) {
      try {
        await spotifyPlayerRef.current.pause();
      } catch (e) {
        console.error("[SpotifySDK] Pause error:", e);
      }
    }
  }, []);

  const setVolume = useCallback(
    async (volume: number) => {
      if (spotifyPlayerRef.current) {
        try {
          await spotifyPlayerRef.current.setVolume(volume);
        } catch (e) {
          console.error("[SpotifySDK] Set volume error:", e);
        }
      }
    },
    []
  );

  return {
    player: spotifyPlayerRef.current,
    playTrack,
    pausePlayback,
    setVolume,
  };
}

