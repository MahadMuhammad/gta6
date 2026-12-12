import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Keep the cinematic out of the initial page load. Reassemble its transport
// parts before Vite copies public/ or serves byte ranges in development.
function assembleTrailer() {
  const media = fileURLToPath(new URL("./media/", import.meta.url));
  const expected = readFileSync(media + "trailer.sha256", "utf8").trim();
  const video = Buffer.concat(
    readdirSync(media)
      .filter((name) => /^trailer-\d{2}\.part$/.test(name))
      .sort()
      .map((name) => readFileSync(media + name)),
  );
  if (createHash("sha256").update(video).digest("hex") !== expected) {
    throw Error(
      "The trailer is incomplete. Restore app/media from Git and rerun the build.",
    );
  }
  writeFileSync(
    new URL("./public/trailer/neon-debt.mp4", import.meta.url),
    video,
  );
}

export default defineConfig({
  plugins: [
    {
      name: "neon-trailer",
      configResolved() {
        assembleTrailer();
      },
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && /^\/trailer\/?(\?|$)/.test(req.url)) {
            req.url = req.url.replace(/^\/trailer\/?/, "/trailer/index.html");
          }
          next();
        });
      },
    },
  ],
});
