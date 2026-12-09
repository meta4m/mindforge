import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// base: "./" so the built app works from any sub-path when served
// to multiple users in the next phase.
export default defineConfig({
  base: "./",
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/apple-touch-icon.png"],
      manifest: {
        name: "MindForge — Memory practice",
        short_name: "MindForge",
        description:
          "Practice visual memory, spaced repetition, active recall, memory palaces, pairs, and n-back.",
        theme_color: "#101b2a",
        background_color: "#f3f5ef",
        display: "standalone",
        start_url: ".",
        scope: ".",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
      },
    }),
  ],
});
