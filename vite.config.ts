import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/linear-surface-lab/",
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom"],
          "vendor-yjs": ["yjs"],
          "vendor-icons": ["lucide-react"],
          "mcp-snapshot": ["./src/data/liveMcpSnapshot.ts"],
        },
      },
    },
  },
});
