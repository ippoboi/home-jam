"use client";

import { authClient } from "@/lib/auth-client";
import { LogOut, Music, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Image from "next/image";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/sign-in");
    }
  }, [session, isPending, router]);

  const handleLogout = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/sign-in");
        },
      },
    });
  };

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
    <div className="min-h-screen bg-black text-white p-6">
      <nav className="flex items-center justify-between mb-12">
        <div className="flex items-center gap-2">
          <Music className="h-8 w-8 text-[#1DB954]" />
          <span className="text-2xl font-bold tracking-tighter">JamSync</span>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-full border border-gray-700 px-4 py-2 text-sm font-medium hover:bg-gray-900 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </nav>

      <main className="max-w-4xl mx-auto">
        <div className="bg-linear-to-b from-[#1DB954]/20 to-transparent rounded-3xl p-8 mb-8 border border-[#1DB954]/10">
          <div className="flex items-center gap-6">
            <div className="h-20 w-20 rounded-full bg-gray-800 flex items-center justify-center relative overflow-hidden border-2 border-[#1DB954]">
              {session.user.image ? (
                <Image
                  src={session.user.image}
                  alt={session.user.name}
                  fill
                  className="object-cover"
                />
              ) : (
                <User className="h-10 w-10 text-gray-500" />
              )}
            </div>
            <div>
              <h2 className="text-3xl font-bold">
                Welcome back, {session.user.name}
              </h2>
              <p className="text-gray-400">{session.user.email}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div
            onClick={() => router.push("/room/create")}
            className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800 hover:border-[#1DB954]/50 transition-colors cursor-pointer group"
          >
            <h3 className="text-xl font-bold mb-2 group-hover:text-[#1DB954] transition-colors">
              Start a New Jam
            </h3>
            <p className="text-gray-400">
              Create a room and invite your friends to listen along.
            </p>
          </div>
          <div
            onClick={() => router.push("/join")}
            className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800 hover:border-[#1DB954]/50 transition-colors cursor-pointer group"
          >
            <h3 className="text-xl font-bold mb-2 group-hover:text-[#1DB954] transition-colors">
              Join a Session
            </h3>
            <p className="text-gray-400">
              Enter a room code to synchronize with another host.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
