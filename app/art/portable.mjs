import {
  readFileSync as read,
  writeFileSync as write,
  readdirSync as list,
} from "node:fs";
import { extname } from "node:path";
const types = {
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ogg": "audio/ogg",
  ".glb": "model/gltf-binary",
  ".hdr": "application/octet-stream",
};
const pack = (f) =>
  "data:" +
  types[extname(f)] +
  ";base64," +
  read("dist/" + f).toString("base64");
const files = Object.fromEntries(
  list("dist")
    .filter((f) => types[extname(f)] && f !== "meridian.png")
    .map((f) => [f, pack(f)]),
);
const licenses = list("dist/licenses")
  .map((f) => f + "\n" + read("dist/licenses/" + f, "utf8"))
  .join("\n\n");
let html = read("dist/index.html", "utf8");
html = html.replace(
  /<script type="module" crossorigin src="\/(.*?)"><\/script>/,
  (_, file) =>
    "<script>window.neonFiles=" +
    JSON.stringify(files) +
    '</script><script type="module">' +
    read("dist/" + file, "utf8").replaceAll("</script", "<\\/script") +
    "</script>",
);
html = html.replace(
  /<link rel="stylesheet" crossorigin href="\/(.*?)">/,
  (_, file) =>
    "<style>" +
    read("dist/" + file, "utf8").replace(
      /url\(["']?\/([^"')]+)["']?\)/g,
      (_, name) => 'url("' + pack(name) + '")',
    ) +
    "</style>",
);
html = html.replace(
  "</body>",
  () =>
    '<script type="text/plain" id="licenses">' + licenses + "</script></body>",
);
write("Neon-Debt.html", html);
