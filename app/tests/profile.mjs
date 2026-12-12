import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
p.on("pageerror", (e) => console.error(e));
await p.goto(process.env.URL || "http://localhost:3000");
await p.click("#start");
await p.waitForSelector("#hud:not([hidden])", { timeout: 30000 });
let data = [];
for (let low of [false, true]) {
  let result = await p.evaluate(async (low) => {
    const { v, g, sound } = inspectGame();
    v.low = low;
    v.resize();
    let samples = [],
      t = 0;
    const gl = v.renderer.getContext(),
      ext = gl.getExtension("WEBGL_debug_renderer_info");
    for (let i = 0; i < 29; i++) {
      const time = await new Promise(requestAnimationFrame);
      if (i > 4) samples.push(time - t);
      t = time;
    }
    let order = [...samples].sort((a, b) => a - b);
    const pct = (x) => +order[Math.ceil(x * samples.length) - 1].toFixed(1);
    return {
      low,
      stage: g.stage,
      render: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      DPR: devicePixelRatio,
      renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      music: sound.tracks,
      p50: pct(0.5),
      p95: pct(0.95),
      p99: pct(0.99),
      samples: samples.map((x) => +x.toFixed(1)),
      renderStats: v.renderer.info.render,
    };
  }, low);
  console.log(result);
  data.push(result);
  fs.writeFileSync("qa/frames.json", JSON.stringify(data, null, 2));
  if (!low) {
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.screenshot({ path: "qa/street-high.jpg", quality: 92 });
    await p.setViewportSize({ width: 1920, height: 1080 });
  }
}
await browser.close();
