"use client";

import { authClient } from "@/lib/auth-client";
import { Music, Plus, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Image from "next/image";
import { useMutation } from "@tanstack/react-query";

export default function CreateRoomPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/sign-in");
    }
  }, [session, isPending, router]);

  const createRoomMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/rooms", { method: "POST" });
      if (!res.ok) throw new Error("Failed to create room");
      return res.json();
    },
    onSuccess: (data) => {
      router.push(`/room/${data.roomCode}`);
    },
  });

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-[#1DB954]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#1DB954] border-t-transparent" />
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white p-4">
      <div className="w-full max-w-md space-y-8 text-center">
        <div className="flex flex-col items-center">
          <div className="rounded-full bg-[#1DB954] p-4 mb-4">
            <Plus className="h-12 w-12 text-black" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Start a Jam</h1>
          <p className="mt-2 text-gray-400">
            Create a room and invite your friends to listen along.
          </p>
        </div>

        <div className="bg-linear-to-b from-[#1DB954]/20 to-transparent rounded-3xl p-6 border border-[#1DB954]/10">
          <div className="flex items-center gap-4 mb-4">
            <div className="h-12 w-12 rounded-full bg-gray-800 flex items-center justify-center relative overflow-hidden border-2 border-[#1DB954]">
              {session.user.image ? (
                <Image
                  src={session.user.image}
                  alt={session.user.name}
                  fill
                  className="object-cover"
                />
              ) : (
                <Music className="h-6 w-6 text-gray-500" />
              )}
            </div>
            <div className="text-left">
              <h3 className="font-bold text-lg">{session.user.name}</h3>
              <p className="text-gray-400 text-sm">Host</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Users className="h-4 w-4" />
            <span>
              You&apos;ll be able to control playback and manage the queue
            </span>
          </div>
        </div>

        {createRoomMutation.isError && (
          <div className="rounded-lg bg-red-900/20 border border-red-500/20 px-4 py-3 text-red-400 text-sm">
            {(createRoomMutation.error as Error).message}
          </div>
        )}

        <button
          onClick={() => createRoomMutation.mutate()}
          disabled={createRoomMutation.isPending}
          className="flex w-full items-center justify-center gap-3 rounded-full bg-[#1DB954] px-8 py-4 text-lg font-bold text-black transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
        >
          {createRoomMutation.isPending ? (
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-black border-t-transparent" />
          ) : (
            <>
              <Plus className="h-6 w-6" />
              Create Room
            </>
          )}
        </button>

        <div className="mt-12 pt-8 border-t border-gray-800">
          <p className="text-sm text-gray-400">
            Want to join an existing session instead?
          </p>
          <button
            className="mt-4 text-[#1DB954] hover:underline font-medium"
            onClick={() => router.push("/join")}
          >
            Join with room code
          </button>
        </div>
      </div>
    </div>
  );
}
