// npm run owner-web:build. SUPABASE_URL and SUPABASE_ANON_KEY come from the build's environment
// (repository variables in .github/workflows/owner-web.yml). The anon key is public by design;
// the service key never goes near this site.
import { defineConfig } from 'vite';

export default defineConfig({
  root: __dirname,
  base: './',
  define: {
    __OWNER_CONFIG__: JSON.stringify({
      url: process.env.SUPABASE_URL ?? '',
      anonKey: process.env.SUPABASE_ANON_KEY ?? '',
    }),
  },
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022' },
  server: { fs: { allow: ['..'] } },
});
