// Vite turns a "?url" import into the bundled file's address.
declare module '*?url' {
  const url: string;
  export default url;
}

/** Set by vite.config.ts from the build's environment. */
declare const __OWNER_CONFIG__: { url: string; anonKey: string };

declare module '*.css';
