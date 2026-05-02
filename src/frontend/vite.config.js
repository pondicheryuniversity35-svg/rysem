import { fileURLToPath, URL } from "url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import environment from "vite-plugin-environment";

const ii_url =
  process.env.DFX_NETWORK === "local"
    ? `http://rdmx6-jaaaa-aaaaa-aaadq-cai.localhost:8081/`
    : `https://identity.internetcomputer.org/`;

process.env.II_URL = process.env.II_URL || ii_url;
process.env.STORAGE_GATEWAY_URL =
  process.env.STORAGE_GATEWAY_URL || "https://blob.caffeine.ai";

export default defineConfig({
  logLevel: "error",
  build: {
    emptyOutDir: true,
    sourcemap: false,
    minify: "esbuild",
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom"],
          "vendor-router": ["@tanstack/react-router"],
          "vendor-query": ["@tanstack/react-query"],
          "vendor-motion": ["motion"],
          "vendor-dfinity": [
            "@dfinity/agent",
            "@dfinity/auth-client",
            "@dfinity/candid",
            "@dfinity/identity",
            "@dfinity/principal",
          ],
          "chunk-images": [
            "./src/pages/images/ImagePage.tsx",
            "./src/pages/images/ImageEditor.tsx",
          ],
          "chunk-documents": ["./src/pages/documents/DocumentPage.tsx"],
          "chunk-audio": ["./src/pages/audio/AudioPage.tsx"],
          "chunk-video": ["./src/pages/video/VideoPage.tsx"],
          "chunk-data": ["./src/pages/data/DataPage.tsx"],
          "chunk-archives": ["./src/pages/archives/ArchivePage.tsx"],
          "chunk-code": ["./src/pages/code/CodePage.tsx"],
          "chunk-tools": [
            "./src/pages/tools/BatchRenamePage.tsx",
            "./src/pages/tools/DuplicateDetectorPage.tsx",
            "./src/pages/tools/FileSizeAnalyzerPage.tsx",
          ],
        },
      },
    },
  },
  css: {
    postcss: "./postcss.config.js",
  },
  optimizeDeps: {
    esbuildOptions: {
      define: {
        global: "globalThis",
      },
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:4943",
        changeOrigin: true,
      },
    },
  },
  plugins: [
    environment("all", { prefix: "CANISTER_" }),
    environment("all", { prefix: "DFX_" }),
    environment(["II_URL"]),
    environment(["STORAGE_GATEWAY_URL"]),
    react(),
  ],
  resolve: {
    alias: [
      {
        find: "declarations",
        replacement: fileURLToPath(new URL("../declarations", import.meta.url)),
      },
      {
        find: "@",
        replacement: fileURLToPath(new URL("./src", import.meta.url)),
      },
    ],
    dedupe: ["@dfinity/agent"]
  },
});
