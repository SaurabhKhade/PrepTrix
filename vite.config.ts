import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "favicon.ico", "apple-touch-icon.png"],
      manifest: {
        name: "Preptrix",
        short_name: "Preptrix",
        description: "SDE-2 Interview Preparation Tracker",
        // Changed to match your dark theme
        theme_color: "#0f172a", 
        background_color: "#020617", 
        display: "standalone",
        icons: [
          {
            // Updated to match your exact filenames
            src: "/web-app-manifest-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable"
          },
          {
            // Updated to match your exact filenames
            src: "/web-app-manifest-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable"
          }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        runtimeCaching: [
          {
            urlPattern: /\/plan\/.*\.csv$/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "plan-cache",
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /\/prompts\/.*\.md$/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "prompts-cache",
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ],
});