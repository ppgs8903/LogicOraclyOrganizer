import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { defineConfig } from 'vite';

// GitHub Pages 项目站：base 必须是仓库名；prerender 全部路由成静态 HTML
export default defineConfig({
  base: '/LogicOraclyOrganizer/',
  plugins: [
    tanstackStart({
      prerender: { enabled: true, crawlLinks: false },
    }),
    react(),
    tailwindcss(),
  ],
  resolve: { alias: { '@': path.resolve(__dirname, 'src/app-web') } },
});
