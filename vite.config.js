import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
    plugins: [tailwindcss()],
    server: {
        port: 5173,
        origin: "http://localhost:5173",
        cors: true,
    },
    build: {
        outDir: "assets/built",
        emptyOutDir: true,
        manifest: false,
        rollupOptions: {
            input: "assets/js/main.js",
            output: {
                entryFileNames: "main.js",
                chunkFileNames: "main.js",
                assetFileNames: "main[extname]",
            },
        },
    },
});
