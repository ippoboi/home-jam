"use client";

import { authClient } from "@/lib/auth-client";
import { Music, Users } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

export default function JoinPage() {
  const [roomCode, setRoomCode] = useState("");
  const router = useRouter();

  const joinMutation = useMutation({
    mutationFn: async (code: string) => {
      // First, sign in anonymously if not already signed in
      const session = await authClient.getSession();
      if (!session.data) {
        const authResult = await authClient.signIn.anonymous();
        if (!authResult.data?.user) {
          throw new Error("Failed to create anonymous session");
        }
      }

      // Check if room exists
      const res = await fetch(`/api/rooms/${code.toUpperCase()}`);
      if (!res.ok) {
        if (res.status === 404) throw new Error("Room not found");
        throw new Error("Failed to join room");
      }
      return res.json();
    },
    onSuccess: (data) => {
      router.push(`/room/${data.roomCode}`);
    },
  });

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode.trim()) return;
    joinMutation.mutate(roomCode);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white p-4">
      <div className="w-full max-w-md space-y-8 text-center">
        <div className="flex flex-col items-center">
          <div className="rounded-full bg-[#1DB954] p-4 mb-4">
            <Users className="h-12 w-12 text-black" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Join a Jam</h1>
          <p className="mt-2 text-gray-400">
            Enter a room code to start listening with friends.
          </p>
        </div>

        <form onSubmit={handleJoinRoom} className="mt-8 space-y-6">
          <div>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="Enter room code"
              maxLength={6}
              className="w-full rounded-lg bg-gray-900 border border-gray-700 px-4 py-3 text-center text-2xl font-mono tracking-widest uppercase placeholder-gray-500 focus:border-[#1DB954] focus:outline-none focus:ring-1 focus:ring-[#1DB954]"
              disabled={joinMutation.isPending}
            />
          </div>

          {joinMutation.isError && (
            <div className="rounded-lg bg-red-900/20 border border-red-500/20 px-4 py-3 text-red-400 text-sm">
              {(joinMutation.error as Error).message}
            </div>
          )}

          <button
            type="submit"
            disabled={joinMutation.isPending || !roomCode.trim()}
            className="flex w-full items-center justify-center gap-3 rounded-full bg-[#1DB954] px-8 py-4 text-lg font-bold text-black transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
          >
            {joinMutation.isPending ? (
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-black border-t-transparent" />
            ) : (
              <>
                <Music className="h-6 w-6" />
                Join Room
              </>
            )}
          </button>
        </form>

        <div className="mt-12 pt-8 border-t border-gray-800">
          <p className="text-sm text-gray-400">
            Want to host your own session?
          </p>
          <button
            className="mt-4 text-[#1DB954] hover:underline font-medium"
            onClick={() => router.push("/sign-in")}
          >
            Sign in with Spotify
          </button>
        </div>
      </div>
    </div>
  );
}
