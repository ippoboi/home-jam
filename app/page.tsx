import { Music, Users, Headphones } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-black text-white">
      <main className="flex min-h-screen w-full max-w-4xl flex-col items-center justify-center py-32 px-8">
        <div className="text-center space-y-8">
          {/* Logo */}
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="rounded-full bg-[#1DB954] p-3">
              <Music className="h-8 w-8 text-black" />
            </div>
            <h1 className="text-5xl font-bold tracking-tight">JamSync</h1>
          </div>

          {/* Tagline */}
          <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Synchronized social listening for everyone. Host with Spotify
            Premium, guests join for free with seamless audio sync.
          </p>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 mb-16">
            <div className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800">
              <Users className="h-8 w-8 text-[#1DB954] mx-auto mb-4" />
              <h3 className="font-bold mb-2">Social Listening</h3>
              <p className="text-gray-400 text-sm">
                Listen together in real-time with friends, no matter where you
                are.
              </p>
            </div>
            <div className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800">
              <Headphones className="h-8 w-8 text-[#1DB954] mx-auto mb-4" />
              <h3 className="font-bold mb-2">Zero Friction</h3>
              <p className="text-gray-400 text-sm">
                Guests join instantly with room codes. No sign-up required.
              </p>
            </div>
            <div className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800">
              <Music className="h-8 w-8 text-[#1DB954] mx-auto mb-4" />
              <h3 className="font-bold mb-2">Perfect Sync</h3>
              <p className="text-gray-400 text-sm">
                Automatic YouTube fallback keeps everyone in perfect sync.
              </p>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href="/sign-in"
              className="flex items-center gap-3 bg-[#1DB954] text-black px-8 py-4 rounded-full font-bold text-lg hover:bg-[#1ed760] transition-colors"
            >
              <Music className="h-6 w-6" />
              Host a Session
            </Link>
            <Link
              href="/join"
              className="flex items-center gap-3 border border-gray-700 text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-gray-900 transition-colors"
            >
              <Users className="h-6 w-6" />
              Join a Room
            </Link>
          </div>

          <p className="text-sm text-gray-500 mt-8">
            Hosting requires Spotify Premium • Guests can join for free
          </p>
        </div>
      </main>
    </div>
  );
}
