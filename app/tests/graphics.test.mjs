import { test } from "node:test";
import assert from "node:assert/strict";
import { bufferSize, FrameLimit } from "../src/graphics.ts";
test("render targets fit the requested frame and preserve aspect", () => {
  for (const [quality, w] of Object.entries({
    hd: 1920,
    qhd: 2560,
    uhd: 3840,
    low: 768,
  }))
    assert.deepEqual(bufferSize(quality, 1280, 720, 1), [w, (w * 9) / 16]);
  assert.deepEqual(bufferSize("auto", 1280, 720, 1), [1280, 720]);
  assert.deepEqual(bufferSize("auto", 1920, 1080, 2), [1920, 1080]);
  assert.deepEqual(bufferSize("uhd", 1440, 1080, 1), [2880, 2160]);
});
test("frame budgets across refresh rates and long pauses", () => {
  for (const hz of [60, 120, 144])
    for (const rate of [0, 30, 60, 120]) {
      const limiter = new FrameLimit();
      let count = 0;
      for (let i = 0; i < hz * 5; i++)
        count += Number(limiter.ready(1 + (i * 1000) / hz, rate));
      assert.equal(count, 5 * Math.min(rate || hz, hz));
      assert.ok(limiter.ready(10001, rate));
      if (rate) assert.ok(!limiter.ready(10002, rate));
    }
});
