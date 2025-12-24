"use client";

import { authClient } from "@/lib/auth-client";
import { Music } from "lucide-react";
import { useState } from "react";

export default function SignInPage() {
  const [isLoading, setIsLoading] = useState(false);

  const handleSpotifyLogin = async () => {
    setIsLoading(true);
    try {
      await authClient.signIn.social({
        provider: "spotify",
        callbackURL: "/dashboard",
      });
    } catch (error) {
      console.error("Sign in failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white p-4">
      <div className="w-full max-w-md space-y-8 text-center">
        <div className="flex flex-col items-center">
          <div className="rounded-full bg-[#1DB954] p-4 mb-4">
            <Music className="h-12 w-12 text-black" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">JamSync</h1>
          <p className="mt-2 text-gray-400">
            Synchronized social listening for everyone.
          </p>
        </div>

        <div className="mt-8">
          <button
            onClick={handleSpotifyLogin}
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-3 rounded-full bg-[#1DB954] px-8 py-4 text-lg font-bold text-black transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
          >
            {isLoading ? (
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-black border-t-transparent" />
            ) : (
              <>
                <Music className="h-6 w-6" />
                Login with Spotify
              </>
            )}
          </button>
          <p className="mt-4 text-xs text-gray-500 uppercase tracking-widest font-semibold">
            Host Premium Account Required
          </p>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-800">
          <p className="text-sm text-gray-400">
            Just joining a jam? You don&apos;t need an account to listen!
          </p>
          <button
            className="mt-4 text-[#1DB954] hover:underline font-medium"
            onClick={() => (window.location.href = "/")}
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
