import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig } from 'vite'

// Aliases map short @ paths to actual src/ folders.
// Every component imports from e.g. '@lib/documents' instead of
// '../../../lib/documents' — shorter, refactor-safe, reads clearly.
export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            '@lib': path.resolve(__dirname, './src/lib'),
            '@types': path.resolve(__dirname, './src/types'),
            '@components': path.resolve(__dirname, './src/components/'),
            '@pages': path.resolve(__dirname, './src/pages'),
            '@hooks': path.resolve(__dirname, './src/hooks'),
            '@utils': path.resolve(__dirname, './src/utils'),
            '@shared': path.resolve(__dirname, './src/shared'),
            '@modules': path.resolve(__dirname,"./src/modules")
        },
    },
})
