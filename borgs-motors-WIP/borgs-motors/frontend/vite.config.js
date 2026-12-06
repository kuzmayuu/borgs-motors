import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev: React runs on http://localhost:5173 and every /api/... call is forwarded to XAMPP:
//   /api/products  ->  http://localhost/borgs-motors/backend/api/products
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, "/borgs-motors/backend/api"),
      },
    },
  },
});
