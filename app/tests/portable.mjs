import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const server = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(readFileSync("Neon-Debt.html"));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
import assert from "node:assert/strict";
let b = await chromium.launch({
  executablePath: process.env.BROWSER || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  let p = await b.newPage();
  p.on("pageerror", (e) => console.error(e));
  const requests = [];
  p.on("request", (r) => {
    if (r.url().startsWith("http")) requests.push(r.url());
  });
  await p.goto("http://127.0.0.1:" + server.address().port + "/");
  await p.context().setOffline(true);
  await p.click("#start");
  await p.waitForSelector("#hud:not([hidden])", { timeout: 16000 });
  await p.keyboard.down("w");
  await p.waitForTimeout(1800);
  await p.keyboard.up("w");
  await p.getByText(/Enter car/i).waitFor({ timeout: 5000 });
  await p.keyboard.press("e");
  await p.getByText(/Exit vehicle/i).waitFor({ timeout: 5000 });
  assert.equal(requests.length, 1);
  assert.equal(
    await p.evaluate(() => "inspectGame" in window || "jump" in window),
    false,
  );
  console.log(
    "Offline file passed, including vehicle entry and production debug isolation.",
  );
} finally {
  server.close();
  await b.close();
}
