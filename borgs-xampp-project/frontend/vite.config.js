import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// DEV: "npm run dev" serves React on :5173 and forwards /borgs/api/* to XAMPP's Apache (http://localhost/borgs/api/*).
// If your htdocs folder is not named "borgs", change the two "/borgs" below and VITE_API_BASE in .env.
export default defineConfig({
  plugins: [react()],
  base: "./",   // relative paths, so the built site works in any htdocs folder
  server: { proxy: { "/borgs": "http://localhost" } },
});
