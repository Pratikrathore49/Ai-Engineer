import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig } from 'vite'

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            '@app': path.resolve(__dirname, './src/app'),
            '@modules': path.resolve(__dirname, './src/modules'),
            '@shared': path.resolve(__dirname, './src/shared'),
            '@infrastructure': path.resolve(__dirname, './src/infrastructure'),
            '@auth': path.resolve(__dirname, "./src/modules/auth"),
            '@chat': path.resolve(__dirname, "./src/modules/chat"),
            '@dashboard': path.resolve(__dirname, "./src/modules/dashboard"),
            '@documents': path.resolve(__dirname, "./src/modules/documents"),
            '@search': path.resolve(__dirname, "./src/modules/search"),

        },
    },
})
