import { defineConfig } from "vite";

function devCspPlugin() {
  return {
    name: "dev-csp-localhost",
    apply: "serve" as const,
    transformIndexHtml(html: string) {
      return html.replace(
        "connect-src 'self' ",
        "connect-src 'self' ws://localhost:* http://localhost:* ",
      );
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  base: "./",
  plugins: [devCspPlugin()],
});
