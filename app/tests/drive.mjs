import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.BROWSER || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const press = (k) => p.keyboard.press(k);
  const shot = async (name) => {
    await p.waitForTimeout(500);
    await p.screenshot({ path: "qa/" + name + ".jpg", quality: 91 });
  };
  const see = async (name) =>
    p.getByText(name, { exact: true }).first().waitFor({ state: "visible" });
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.evaluate(() => {
    localStorage.setItem(
      "neon-debt:1",
      JSON.stringify({
        v: 1,
        check: "ENTRY",
        helped: false,
        forgive: false,
        quiet: true,
        paid: false,
      }),
    );
  });
  await p.reload();
  await see("Continue");
  await shot("continue");
  await p.click("#drive");
  await p.waitForSelector(".speed");
  await shot("south");
  await press("m");
  await see("District map");
  await shot("atlas");
  await p.getByRole("button", { name: "Ferry Terminal" }).click();
  await see("Drive to Ferry Terminal");
  await press("m");
  await shot("route");
  const rect = await p.locator("#atlas").boundingBox();
  await p.mouse.click(
    rect.x + (rect.width * 141) / 476,
    rect.y + (rect.height * 376) / 540,
  );
  await see("Drive to Night Market");
  await press("m");
  await p.getByRole("button", { name: "Start night run" }).click();
  await p.waitForSelector(".progress");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => parseInt(document.querySelector(".speed").innerText) > 15,
  );
  await p.keyboard.up("w");
  await press("m");
  await see("District map");
  const time = await p.locator(".progress").innerText();
  await p.waitForTimeout(450);
  assert.equal(await p.locator(".progress").innerText(), time);
  await press("m");
  await press("r");
  await p.waitForFunction(
    () => parseInt(document.querySelector(".speed").innerText) === 0,
  );
  await press("p");
  await p.getByRole("button", { name: "Main menu" }).click();
  await see("Continue");
  await p.click("#start");
  await p.waitForSelector(".mission");
  await p
    .getByText(/Staff badge on left/)
    .first()
    .waitFor();
  await press("m");
  await see("Floor plan");
  await shot("floor");
  await press("m");
  await p.waitForSelector("dialog", { state: "hidden" });
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("neon-debt:1")).check,
    ),
    "ENTRY",
  );
  await press("p");
  await p.getByRole("button", { name: "Main menu" }).click();
  await p.click("#new-game");
  await p.waitForSelector(".mission");
  await p.reload();
  await see("Start mission");
  assert.deepEqual(errors, []);
  console.log(
    "Free drive, route, trial, retry, map pause and story isolation passed",
  );
} finally {
  await b.close();
}
