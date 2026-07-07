import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The backend address differs between plain local development (localhost)
// and Docker Compose (the "backend" service name), so it is configurable.
const backendUrl = process.env.BACKEND_URL || "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    // Vite blocks unknown Host headers by default; inside Docker Compose the
    // test container reaches this server as "frontend".
    allowedHosts: ["frontend"],
    proxy: {
      "/api": {
        target: backendUrl,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
