import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(100000);
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.click("#options");
  await p.selectOption("#resolution", "uhd");
  await p.selectOption("#fps", "120");
  await p.check("#counters");
  await p.reload();
  await p.click("#options");
  assert.equal(await p.inputValue("#resolution"), "uhd");
  assert.equal(await p.inputValue("#fps"), "120");
  assert(await p.isChecked("#counters"));
  await p.click("dialog button");
  await p.click("#start");
  await p.waitForSelector("#readout:not([hidden])");
  await p.keyboard.press("p");
  await p.getByText("Resume", { exact: true }).waitFor();
  const size = () =>
    p.evaluate(() => {
      const c = document.querySelector("canvas"),
        gl = c.getContext("webgl2");
      return [gl.drawingBufferWidth, gl.drawingBufferHeight];
    });
  console.log("readout", await p.locator("#readout").textContent());
  assert.deepEqual(await size(), [3840, 2160]);
  await p.getByRole("button", { name: "Settings" }).click();
  for (const [mode, target] of [
    ["hd", [1920, 1080]],
    ["qhd", [2560, 1440]],
    ["low", [768, 432]],
  ]) {
    await p.selectOption("#resolution", mode);
    assert.deepEqual(await size(), target);
    console.log(mode, target);
  }
  await p.selectOption("#fps", "30");
  await p.click("dialog button");
  await p.getByText("Resume", { exact: true }).click();
  await p.waitForSelector("#readout:not([hidden])");
  assert.match(await p.locator("#readout").textContent(), /768 × 432/);
  await p.goto(new URL("/trailer/", p.url()).href);
  await p.waitForFunction(
    () =>
      document.querySelector("video").readyState >= 1 ||
      document.querySelector("video").error,
  );
  const v = await p.evaluate(async () => {
    const m = document.querySelector("video");
    m.muted = true;
    await m.play();
    m.currentTime = m.duration / 2;
    await new Promise((r) => m.addEventListener("seeked", r, { once: true }));
    return [m.duration, m.videoWidth, m.videoHeight];
  });
  console.log("seek ok", v);
  assert.deepEqual(v, [40, 1920, 1080]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
