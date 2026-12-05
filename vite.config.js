import { defineConfig } from 'vite';

// base './' — чтобы сборка работала на GitHub Pages / любом подкаталоге
export default defineConfig({
  base: './',
  server: { host: true },
});
