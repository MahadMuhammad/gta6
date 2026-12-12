import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.BROWSER || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const origin = process.env.URL || "http://localhost:3000";
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
const press = (k) => p.keyboard.press(k);
const shot = async (name) => {
  await p.waitForTimeout(600);
  await p.screenshot({ path: "qa/" + name + ".jpg", quality: 90 });
};
const see = async (text) =>
  p
    .getByText(text, { exact: true })
    .first()
    .waitFor({ state: "visible", timeout: 8000 });
const begin = async () => {
  await p.click("#start");
  await p.waitForSelector("#hud:not([hidden])", { timeout: 25000 });
};
const jump = async (checkpoint) => {
  await p.evaluate((check) => window.jump(check), checkpoint);
  await p.waitForTimeout(480);
};
try {
  await p.goto(origin);
  await p.evaluate(() => document.fonts.ready);
  await shot("title");
  await p.click("#keys");
  await see("Back");
  await press("Enter");
  await p.click("#options");
  await p.selectOption("#resolution", "low");
  await p.click("dialog button");
  await begin();
  await shot("street");
  console.log(
    await p.evaluate(() => [
      inspectGame().sound.ctx.state,
      inspectGame().v.renderer.info.render,
      inspectGame().g.stage,
    ]),
  );
  await press("p");
  await see("Resume");
  const a = await p.evaluate(() => inspectGame().g.left);
  await p.waitForTimeout(350);
  assert.equal(await p.evaluate(() => inspectGame().g.left), a);
  await press("Enter");
  await p.keyboard.down("w");
  await p.waitForTimeout(1900);
  await p.keyboard.up("w");
  assert.ok(await p.evaluate(() => inspectGame().g.p.z < 6.9));
  await jump("ENTRY");
  await shot("laundry");
  await p.evaluate(() => {
    const { g } = inspectGame();
    g.p = { x: -4, z: -5 };
  });
  await press("e");
  await see("Employee badge");
  await press("h");
  await see("Mission help");
  await p.getByText(/Blue, White, then Gold/).waitFor();
  await press("h");
  await see("Employee badge");
  for (let k of ["1", "3", "2"]) await press(k);
  await p.waitForFunction(() => inspectGame().g.zone === "lab");
  await shot("hall");
  await p.evaluate(() => {
    const { g } = inspectGame();
    g.p = { x: 0, z: 6 };
  });
  await press("e");
  await see("Human verification");
  for (let k of ["2", "1", "3", "1"]) await press(k);
  await see("Beautiful demo. It only knows one question.");
  await press("3");
  await p.waitForFunction(() => inspectGame().g.stage === "TRANSFER");
  await press("p");
  await see("Resume");
  let pct = await p.evaluate(() => inspectGame().g.progress);
  await p.waitForTimeout(310);
  assert.equal(await p.evaluate(() => inspectGame().g.progress), pct);
  await press("Enter");
  await p.evaluate(() => {
    inspectGame().g.progress = 0.4999;
  });
  await p.waitForFunction(() => inspectGame().g.alert > 1);
  await shot("outage");
  await press("h");
  await see("Mission help");
  await p.getByText(/northwest switch/).waitFor();
  await press("Enter");
  assert.equal(await p.evaluate(() => inspectGame().g.power), false);
  await jump("ESCAPE");
  await shot("escape");
  await press("m");
  await p.getByRole("button", { name: "Route via South Quay" }).click();
  assert.equal(await p.evaluate(() => inspectGame().g.gateCount), 9);
  await press("m");
  await shot("detour");
  await p.getByRole("button", { name: "Take pier shortcut" }).click();
  assert.equal(await p.evaluate(() => inspectGame().g.gateCount), 5);

  await p.evaluate(() => {
    let g = inspectGame().g;
    g.interact();
    g.car.x = 50;
    g.car.z = -110;
    g.car.yaw = 3.03;
    g.yaw = 3.03;
    g.gate = 2;
  });
  await shot("waterfront");
  await jump("CLUB_ENCOUNTER");
  await shot("club");
  await p.waitForSelector("#radar:visible");
  assert.equal(await p.locator("#radar").evaluate((c) => c.height), 328);
  await press("p");
  await p.getByRole("button", { name: "Mission help" }).click();
  await p.getByText(/gold switch/).waitFor();
  await p.getByRole("button", { name: "Retry checkpoint" }).click();
  await p.waitForFunction(() => inspectGame().g.enemies.length === 3);
  await p.evaluate(() => {
    let g = inspectGame().g;
    g.hp = 0;
  });
  await see("Mission failed");
  await press("r");
  await p.waitForFunction(() => inspectGame().g.hp > 0);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("neon-debt:1")),
    null,
  );
  await p.reload();
  await begin();
  await p.evaluate(() => {
    const { g } = inspectGame();
    g.p = { x: 6, z: -84 };
    g.time = g.age = 3;
  });
  await p.waitForFunction(() => inspectGame().g.stage === "APPROACH");
  await press("e");
  await p.waitForFunction(() => inspectGame().g.zone === "laundry");
  await p.reload();
  await begin();
  assert.equal(await p.evaluate(() => inspectGame().g.zone), "laundry");
  await p.evaluate(() => document.exitPointerLock());
  await see("Resume");
  console.log(
    "pointer pause",
    await p.evaluate(() => document.querySelector("dialog").open),
  );
  assert.equal(await p.evaluate(() => inspectGame().sound.tracks), true);
  for (const quiet of [true, false]) {
    if (await p.locator("dialog").isVisible()) await press("Enter");
    const result = await p.evaluate(async (q) => {
      let { g } = inspectGame();
      const { route } = await import("/tests/run.mjs");
      route(g, q, g.save.paid, !q);
      return {
        stage: g.stage,
        paid: g.save.paid,
        earned: g.earned,
        quiet: g.save.quiet,
        t: g.time,
        decision: g.save.forgive,
        gates: g.gate,
      };
    }, quiet);
    console.log(result);
    assert.equal(result.stage, "COMPLETE");
    assert.equal(result.gates, quiet ? 5 : 9);
    assert.equal(result.earned, quiet ? 1000000 : 0);
    await see("Mission passed");
    if (quiet) {
      await shot("ending");
      assert.ok(
        await p
          .locator("dialog")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
    }
    await p.reload();
    await see("Replay mission");
    await begin();
  }
  await p.close();
  for (let test of ["storage", "asset", "fallback", "renderer"]) {
    const page = await browser.newPage();
    if (test === "storage")
      await page.addInitScript(() => {
        Object.defineProperty(window, "localStorage", {
          get() {
            throw Error("denied");
          },
        });
      });
    if (test === "asset") await page.route("**/cast.glb", (r) => r.abort());
    if (test === "renderer")
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (t, ...a) {
          return this.id === "world" ? null : get.call(this, t, ...a);
        };
      });
    if (test === "fallback")
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (t, ...a) {
          return t === "webgl2" ? null : get.call(this, t, ...a);
        };
      });
    await page.goto(origin);
    if (test === "storage")
      assert.match(await page.locator("#status").innerText(), /unavailable/);
    else if (test === "fallback") {
      await page.click("#start");
      await page.getByText(/Software 3D/).waitFor();
      await page.screenshot({ path: "qa/software.jpg" });
    } else {
      await page.click("#start");
      await page.getByText("Reload game").waitFor({ timeout: 12000 });
    }
    await page.close();
    console.log(test, "ok");
  }
  assert.deepEqual(errors, []);
  console.log("browser checks passed");
} finally {
  await browser.close();
}
