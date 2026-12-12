import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  await page.goto(process.env.URL || "http://127.0.0.1:3111");
  await page.evaluate(async () => {
    const [{ assets }, { View }, { Game }] = await Promise.all(
      ["assets", "view", "game"].map((x) => import("/src/" + x + ".ts")),
    );
    const a = await assets(),
      g = new Game(),
      canvas = document.createElement("canvas"),
      v = new View(a, canvas);
    g.start();
    g.time = 2.1;
    window.run = { v, g, canvas };
  });
  for (const low of [true, false]) {
    const r = await page.evaluate(
      ({ low, count }) => {
        const { g, v, canvas } = run;
        v.low = low;
        v.resize();
        const gl = v.renderer.getContext();
        v.renderer.info.autoReset = false;
        let samples = [],
          out = new Uint8Array(4);
        for (let i = 0; i < count + 5; i++) {
          v.renderer.info.reset();
          let t = performance.now();
          v.draw(g, 1, 1 / 60);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
          if (i >= 5) samples.push(performance.now() - t);
        }
        const data = canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
        const sorted = samples.slice().sort((a, b) => a - b);
        return {
          low,
          samples,
          p50: sorted[Math.ceil(0.5 * count) - 1],
          p95: sorted[Math.ceil(count * 0.95) - 1],
          stats: v.renderer.info.render,
          res: [canvas.width, canvas.height],
          data,
        };
      },
      { low, count: low ? 20 : 8 },
    );
    const { data, ...stats } = r;
    const path =
      (process.env.PREFIX || "/tmp/scene") + (low ? "-low" : "-high");
    fs.writeFileSync(path + ".jpg", Buffer.from(data, "base64"));
    fs.writeFileSync(path + ".json", JSON.stringify(stats));
    console.log(stats);
  }
} finally {
  await browser.close();
}
