import { SpotifyApi, type AccessToken } from "@spotify/web-api-ts-sdk";

function createSpotifyApi(accessToken: string) {
  const token: AccessToken = {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: 3600,
    refresh_token: "",
  };
  return SpotifyApi.withAccessToken(process.env.SPOTIFY_CLIENT_ID!, token);
}

export async function searchTracks(query: string, accessToken: string) {
  try {
    const api = createSpotifyApi(accessToken);
    const results = await api.search(query, ["track"], "US", 20);
    return { success: true, tracks: results.tracks.items };
  } catch (error) {
    console.error("Error searching tracks:", error);
    return { success: false, error: "Failed to search tracks" };
  }
}

export async function getTrack(trackId: string, accessToken: string) {
  try {
    const api = createSpotifyApi(accessToken);
    const track = await api.tracks.get(trackId);
    return { success: true, track };
  } catch (error) {
    console.error("Error getting track:", error);
    return { success: false, error: "Failed to get track" };
  }
}

export async function getCurrentPlayback(accessToken: string) {
  try {
    const api = createSpotifyApi(accessToken);
    const playback = await api.player.getCurrentlyPlayingTrack();
    return { success: true, playback };
  } catch (error) {
    console.error("Error getting current playback:", error);
    return { success: false, error: "Failed to get current playback" };
  }
}
