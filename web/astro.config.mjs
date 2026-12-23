import { defineConfig } from "astro/config";
import fs from "node:fs";
import path from "node:path";

// Images live next to the Markdown in content/assets; the large PDFs of the library stay in
// the repository root. Both are copied into public/ before Astro starts.
function copyStatic() {
  return {
    name: "copy-static",
    hooks: {
      "astro:config:setup": () => {
        const root = process.cwd();
        const pub = path.join(root, "public");
        fs.cpSync(path.join(root, "content", "assets"), path.join(pub, "assets"), { recursive: true });
        const repo = path.resolve(root, "..");
        const perpus = path.join(repo, "perpus");
        if (fs.existsSync(perpus)) {
          fs.mkdirSync(path.join(pub, "perpus"), { recursive: true });
          for (const f of fs.readdirSync(perpus)) {
            if (f.toLowerCase().endsWith(".pdf")) fs.copyFileSync(path.join(perpus, f), path.join(pub, "perpus", f));
          }
        }
        for (const f of fs.existsSync(repo) ? fs.readdirSync(repo) : []) {
          if (/\.(pdf)$/i.test(f) && !fs.existsSync(path.join(pub, f))) fs.copyFileSync(path.join(repo, f), path.join(pub, f));
        }
      },
    },
  };
}

export default defineConfig({
  site: "https://defani.vercel.app",
  output: "static",
  trailingSlash: "ignore",
  build: { format: "directory" },
  integrations: [copyStatic()],
  vite: {
    server: { watch: { ignored: ["**/public/nb-assets/**", "**/public/assets/**", "**/public/perpus/**"] } },
    plugins: [
      {
        // reload the browser when a Markdown file in content/ changes
        name: "content-reload",
        configureServer(server) {
          const dir = path.join(process.cwd(), "content");
          server.watcher.add(dir);
          server.watcher.on("change", (f) => {
            if (f.startsWith(dir) && /\.(md|ipynb)$/i.test(f)) server.ws.send({ type: "full-reload" });
          });
        },
      },
    ],
  },
});
