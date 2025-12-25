import { useCallback, useEffect, useRef, useState } from "react";
import usePartySocket from "partysocket/react";
import { useRoomStore } from "../stores/roomStore";

export function useWebRTCGuest(roomCode: string, isHost: boolean, userId: string | null) {
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const { setIsAudioStreamActive, setAudioStreamError, room } = useRoomStore();

  const socket = usePartySocket({
    host: process.env.NEXT_PUBLIC_PARTYKIT_HOST || "localhost:1999",
    room: roomCode,
    onMessage(event) {
      if (isHost || !userId) return;

      try {
        const message = JSON.parse(event.data) as {
          type: string;
          data: Record<string, unknown>;
          senderId?: string;
        };

        if (message.type === "webrtc-offer") {
          const data = message.data as {
            targetId: string;
            sdp: RTCSessionDescriptionInit;
          };
          // Only handle if this offer is for us
          if (data.targetId === userId) {
            handleOffer(data.sdp);
          }
        } else if (message.type === "webrtc-ice") {
          const data = message.data as {
            targetId: string;
            candidate: RTCIceCandidateInit;
          };
          if (data.targetId === userId) {
            handleIceCandidate(data.candidate);
          }
        }
      } catch (error) {
        console.error("[WebRTC Guest] Error handling message:", error);
      }
    },
  });

  const handleOffer = useCallback(
    async (offer: RTCSessionDescriptionInit) => {
      console.log("[WebRTC Guest] Received offer");

      const peerConnection = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });

      peerConnection.ontrack = (event) => {
        console.log("[WebRTC Guest] Received remote track");
        if (event.streams[0]) {
          setRemoteStream(event.streams[0]);
          setIsAudioStreamActive(true);
          setAudioStreamError(null);
        }
      };

      peerConnection.onicecandidate = (event) => {
        if (event.candidate && userId && room?.hostId) {
          socket.send(
            JSON.stringify({
              type: "webrtc-ice",
              data: {
                targetId: room.hostId, // Send to host
                senderId: userId,
                candidate: event.candidate.toJSON(),
              },
            })
          );
        }
      };

      peerConnection.onconnectionstatechange = () => {
        console.log(
          "[WebRTC Guest] Connection state:",
          peerConnection.connectionState
        );
        if (
          peerConnection.connectionState === "failed" ||
          peerConnection.connectionState === "disconnected" ||
          peerConnection.connectionState === "closed"
        ) {
          setIsAudioStreamActive(false);
          setRemoteStream(null);
        }
      };

      try {
        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(offer)
        );
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        socket.send(
          JSON.stringify({
            type: "webrtc-answer",
            data: {
              targetId: room?.hostId || "host",
              senderId: userId,
              sdp: answer.toJSON(),
            },
          })
        );

        peerConnectionRef.current = peerConnection;
      } catch (error) {
        console.error("[WebRTC Guest] Error handling offer:", error);
        setAudioStreamError("Failed to establish connection");
      }
    },
    [socket, userId, setIsAudioStreamActive, setAudioStreamError]
  );

  const handleIceCandidate = useCallback(
    async (candidate: RTCIceCandidateInit) => {
      if (!peerConnectionRef.current) {
        console.warn("[WebRTC Guest] No peer connection available");
        return;
      }

      try {
        await peerConnectionRef.current.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (error) {
        console.error("[WebRTC Guest] Error adding ICE candidate:", error);
      }
    },
    []
  );

  const requestConnection = useCallback(() => {
    if (!userId) return;
    console.log("[WebRTC Guest] Requesting connection from host");
    socket.send(
      JSON.stringify({
        type: "webrtc-request",
        data: {
          guestId: userId,
          senderId: userId,
        },
      })
    );
  }, [socket, userId]);

  // Attach stream to audio element
  useEffect(() => {
    if (remoteStream && audioElementRef.current) {
      audioElementRef.current.srcObject = remoteStream;
      audioElementRef.current.play().catch((error) => {
        console.error("[WebRTC Guest] Error playing audio:", error);
      });
    }
  }, [remoteStream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      if (audioElementRef.current) {
        audioElementRef.current.srcObject = null;
      }
    };
  }, []);

  return {
    requestConnection,
    audioElementRef,
    isConnected: !!remoteStream,
  };
}

