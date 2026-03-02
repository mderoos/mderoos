import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(async () => ({
  plugins: [react()],
  // Tauri dev server must bind to this exact port
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      // Avoid triggering re-builds on Rust file changes
      ignored: ["**/src-tauri/**"],
    },
  },
}));
