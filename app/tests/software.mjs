import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: process.env.BROWSER || "/usr/bin/chromium",
});
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.addInitScript(() => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    return t === "webgl2" ? null : get.call(this, t, ...a);
  };
});
p.on("pageerror", (e) => console.error(e));
await p.goto("http://localhost:3000");
await p.click("#start");
await p.waitForSelector("#hud:not([hidden])");
const result = await p.evaluate(async () => {
  const { v } = inspectGame();
  const samples = [];
  let then = 0;
  for (let i = 0; i < 130; i++) {
    const now = await new Promise(requestAnimationFrame);
    if (i >= 10) samples.push(+(now - then).toFixed(1));
    then = now;
  }
  const order = samples.slice().sort((a, b) => a - b);
  return {
    render: [v.renderer.w, v.renderer.h],
    DPR: devicePixelRatio,
    p50: order[59],
    p95: order[113],
    p99: order[118],
    samples,
  };
});
console.log(result.p50, result.p95, result.p99);
const fs = await import("node:fs");
fs.writeFileSync("qa/software.json", JSON.stringify(result, null, 2));
await p.screenshot({ path: "qa/software.jpg", quality: 88 });
await b.close();
