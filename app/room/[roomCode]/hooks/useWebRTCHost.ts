import { useCallback, useEffect, useRef, useState } from "react";
import usePartySocket from "partysocket/react";
import { useRoomStore } from "../stores/roomStore";

interface PeerConnection {
  peerConnection: RTCPeerConnection;
  guestId: string;
}

export function useWebRTCHost(roomCode: string, isHost: boolean) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, PeerConnection>>(new Map());
  const { setIsAudioStreamActive, setAudioStreamError } = useRoomStore();

  const socket = usePartySocket({
    host: process.env.NEXT_PUBLIC_PARTYKIT_HOST || "localhost:1999",
    room: roomCode,
    onMessage(event) {
      if (!isHost) return;

      try {
        const message = JSON.parse(event.data) as {
          type: string;
          data: Record<string, unknown>;
        };

        if (message.type === "webrtc-request") {
          const data = message.data as { guestId: string };
          handleGuestConnectionRequest(data.guestId);
        } else if (message.type === "webrtc-answer") {
          const data = message.data as {
            targetId: string;
            senderId?: string;
            sdp: RTCSessionDescriptionInit;
          };
          // Use senderId if available, otherwise targetId (for backwards compatibility)
          const guestId = data.senderId || data.targetId;
          handleAnswer(guestId, data.sdp);
        } else if (message.type === "webrtc-ice") {
          const data = message.data as {
            targetId: string;
            senderId?: string;
            candidate: RTCIceCandidateInit;
          };
          // Use senderId if available, otherwise targetId
          const guestId = data.senderId || data.targetId;
          handleIceCandidate(guestId, data.candidate);
        }
      } catch (error) {
        console.error("[WebRTC Host] Error handling message:", error);
      }
    },
  });

  const handleGuestConnectionRequest = useCallback(
    async (guestId: string) => {
      if (!localStream) {
        console.warn("[WebRTC Host] No local stream available");
        return;
      }

      console.log("[WebRTC Host] Guest connection request from:", guestId);

      const peerConnection = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });

      // Add local stream tracks
      localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream);
      });

      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socket.send(
            JSON.stringify({
              type: "webrtc-ice",
              data: {
                targetId: guestId,
                candidate: event.candidate.toJSON(),
              },
            })
          );
        }
      };

      peerConnection.onconnectionstatechange = () => {
        console.log(
          `[WebRTC Host] Connection state with ${guestId}:`,
          peerConnection.connectionState
        );
        if (
          peerConnection.connectionState === "failed" ||
          peerConnection.connectionState === "disconnected" ||
          peerConnection.connectionState === "closed"
        ) {
          peerConnectionsRef.current.delete(guestId);
        }
      };

      try {
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);

        socket.send(
          JSON.stringify({
            type: "webrtc-offer",
            data: {
              targetId: guestId,
              sdp: offer,
            },
          })
        );

        peerConnectionsRef.current.set(guestId, {
          peerConnection,
          guestId,
        });
      } catch (error) {
        console.error("[WebRTC Host] Error creating offer:", error);
        setAudioStreamError("Failed to create connection offer");
      }
    },
    [localStream, socket, setAudioStreamError]
  );

  const handleAnswer = useCallback(
    async (guestId: string, answer: RTCSessionDescriptionInit) => {
      const peerConn = peerConnectionsRef.current.get(guestId);
      if (!peerConn) {
        console.warn("[WebRTC Host] No peer connection for guest:", guestId);
        return;
      }

      try {
        await peerConn.peerConnection.setRemoteDescription(
          new RTCSessionDescription(answer)
        );
        console.log("[WebRTC Host] Answer received from:", guestId);
      } catch (error) {
        console.error("[WebRTC Host] Error setting remote description:", error);
        setAudioStreamError("Failed to set remote description");
      }
    },
    [setAudioStreamError]
  );

  const handleIceCandidate = useCallback(
    async (guestId: string, candidate: RTCIceCandidateInit) => {
      const peerConn = peerConnectionsRef.current.get(guestId);
      if (!peerConn) {
        console.warn("[WebRTC Host] No peer connection for guest:", guestId);
        return;
      }

      try {
        await peerConn.peerConnection.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (error) {
        console.error("[WebRTC Host] Error adding ICE candidate:", error);
      }
    },
    []
  );

  const stopStreaming = useCallback(() => {
    // Close all peer connections
    peerConnectionsRef.current.forEach(({ peerConnection }) => {
      peerConnection.close();
    });
    peerConnectionsRef.current.clear();

    // Stop local stream (use ref to avoid circular dependency)
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }

    setIsAudioStreamActive(false);
  }, [setIsAudioStreamActive]);

  const startStreaming = useCallback(async () => {
    try {
      console.log("[WebRTC Host] Requesting display media...");

      // getDisplayMedia requires video - we request both and only use audio
      // User should select "Chrome Tab" option and check "Share tab audio"
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1 },
          height: { ideal: 1 },
          frameRate: { ideal: 1 },
        },
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      // Check if we got audio tracks
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        throw new Error(
          "No audio track captured. Make sure to check 'Share tab audio' when selecting what to share."
        );
      }

      // Stop video tracks - we only need audio
      stream.getVideoTracks().forEach((track) => {
        track.stop();
        stream.removeTrack(track);
      });

      console.log("[WebRTC Host] Audio track captured:", audioTracks[0].label);

      localStreamRef.current = stream;
      setLocalStream(stream);
      setIsAudioStreamActive(true);
      setAudioStreamError(null);

      // Handle stream end (user stops sharing)
      audioTracks.forEach((track) => {
        track.onended = () => {
          console.log("[WebRTC Host] Audio track ended");
          stopStreaming();
        };
      });
    } catch (error) {
      console.error("[WebRTC Host] Error starting stream:", error);
      setAudioStreamError(
        error instanceof Error ? error.message : "Failed to start streaming"
      );
      setIsAudioStreamActive(false);
    }
  }, [setIsAudioStreamActive, setAudioStreamError, stopStreaming]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopStreaming();
    };
  }, [stopStreaming]);

  return {
    startStreaming,
    stopStreaming,
    isStreaming: !!localStream,
  };
}
