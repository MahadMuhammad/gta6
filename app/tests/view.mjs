import { chromium } from "playwright";
let b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
let p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on("console", (x) => console.log(x.text()));
p.on("pageerror", (x) => console.log(x.message));
await p.goto("http://localhost:3000");
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: "/tmp/title.jpg", quality: 90 });
await p.click("#start");
await p.waitForTimeout(2400);
await p.screenshot({ path: "/tmp/gate.jpg", quality: 90 });
await b.close();
