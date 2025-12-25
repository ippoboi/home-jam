import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { anonymous } from "better-auth/plugins";
import { prisma } from "./prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  socialProviders: {
    spotify: {
      clientId: process.env.SPOTIFY_CLIENT_ID as string,
      clientSecret: process.env.SPOTIFY_CLIENT_SECRET as string,
      scope: [
        // Required by Spotify Web Playback SDK "web-playback" scope check
        "user-read-email",
        "user-read-private",
        "user-read-playback-state",
        "user-modify-playback-state",
        "user-read-currently-playing",
        "streaming",
      ],
    },
  },
  plugins: [
    anonymous({
      generateRandomEmail: () =>
        `guest-${crypto.randomUUID().slice(0, 8)}@jamsync.local`,
      generateName: () => `Guest ${Math.floor(Math.random() * 9000) + 1000}`,
      onLinkAccount: async () => {
        return;
      },
    }),
  ],
});
