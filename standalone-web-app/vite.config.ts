import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    server: {
        port: 4173
    },
    preview: {
        port: 4173
    },
    plugins: [react()]
});

// Made with Bob
