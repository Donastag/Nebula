import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      external: [
        'react',
        'react-dom', 
        'framer-motion',
        'lucide-react',
        'recharts',
        '@supabase/supabase-js',
        '@google/genai'
      ]
    }
  }
});