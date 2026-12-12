import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, Mesh, MeshBasicMaterial } from "three";
import { pose, legAngles, stepTarget, doorOpen } from "../src/pose.ts";

function near(a, b, tol = 1e-6) {
  assert.ok(Math.abs(a - b) < tol, a + " vs " + b);
}
test("heel strike and push-off match world travel in both gaits", () => {
  for (const run of [0, 1]) {
    const distance = (Math.PI * 2) / (run ? 2.48 : 3.05);
    const a = stepTarget(0, run, 1);
    const b = stepTarget(1, run, 1);
    near(a.y, b.y);
    near(a.fore, b.fore);
    near(a.pitch, b.pitch);
    for (let i = 0; i < 25; i++) {
      const t = i / 100,
        s = stepTarget(t, run, 1);
      near(a.fore, s.fore + t * distance);
      assert.ok(s.y > 0.08);
    }
  }
});
test("leg reach accounts for calf joint offset", () => {
  for (const fore of [-0.35, 0, 0.35]) {
    const down = 0.7;
    const { thigh, shin } = legAngles(fore, down);
    near(
      fore,
      0.39 * Math.sin(thigh) +
        0.013 * Math.cos(thigh) +
        0.405 * Math.sin(thigh + shin),
    );
    near(
      down,
      0.39 * Math.cos(thigh) -
        0.013 * Math.sin(thigh) +
        0.405 * Math.cos(thigh + shin),
    );
  }
});
test("boot pivots attach once, clear the ground and use the original NPC skeleton", () => {
  const parts = Object.fromEntries(
    [
      "torso",
      "head",
      "arm1",
      "arm-1",
      "hand1",
      "hand-1",
      "leg1",
      "leg-1",
      "calf1",
      "calf-1",
    ].map((n) => [n, new Group()]),
  );
  const sole = new Mesh(undefined, new MeshBasicMaterial({ name: "sole" }));
  parts.calf1.add(sole);
  const body = new Group();
  const g = {
    time: 1,
    heading: 0,
    yaw: 0,
    people: [{ moving: true, pace: 1, yaw: 0 }],
    exchange: 0,
    effect: 0,
    action: 0,
    stride: 0,
    pace: 0,
  };
  const q = { x: 0, z: 0 };
  pose(g, 1, q, body, parts, 1, 1 / 60, 1);
  assert.equal(parts.boot1, undefined);
  for (const pace of [0, 4, 7]) {
    g.pace = pace;
    for (let frame = 0; frame < 120; frame++) {
      g.stride = (frame * Math.PI) / 60;
      pose(g, 0, q, body, parts, pace ? 1 : 0, 1 / 60, 1);
      assert.equal(parts.calf1.children.length, 1);
      near(sole.position.y, 0.405);
      const a = parts.leg1.rotation.x,
        b = parts.calf1.rotation.x + a,
        boot = parts.boot1.rotation.x + b;
      const y =
        body.position.y +
        0.88 -
        0.39 * Math.cos(a) +
        0.013 * Math.sin(a) -
        0.405 * Math.cos(b);
      const floor =
        y -
        0.086 * Math.cos(boot) -
        Math.abs(Math.sin(boot)) * (boot < 0 ? 0.162 : 0.061);
      assert.ok(floor > -0.001, String(floor));
      if (pace === 0) near(floor, 0);
    }
  }
});
test("door opens before seating, then closes and reverses on exit", () => {
  for (const car of [null, {}]) {
    const sample = (u) =>
      doorOpen({
        car,
        exchangeDuration: 0.66,
        exchange: 0.66 * (car ? 1 - u : u),
      });
    near(sample(0), 0);
    near(sample(0.42), 1);
    near(sample(0.72), 1);
    near(sample(1), 0);
  }
});
test("Rae crosses the sill without losing foot clearance on entry and exit", () => {
  const parts = Object.fromEntries(
    [
      "torso",
      "head",
      "arm1",
      "arm-1",
      "hand1",
      "hand-1",
      "leg1",
      "leg-1",
      "calf1",
      "calf-1",
    ].map((n) => [n, new Group()]),
  );
  const body = new Group();
  const c = { x: 0, z: 0, yaw: 0.4 };
  const q = { x: 1.7, z: 0 };
  for (const side of [-1, 1])
    for (const car of [null, c]) {
      const g = {
        car,
        exchangePoint: q,
        exchangeDuration: 0.66,
        people: [],
        cars: [c],
        lastCar: 0,
        side,
      };
      for (let n = 1; n <= 40; n++) {
        g.exchange = (n * 0.66) / 40;
        pose(g, 0, q, body, parts, 0, 1 / 60, 1);
        for (const j of [-1, 1]) {
          const a = parts["leg" + j].rotation.x,
            b = parts["calf" + j].rotation.x + a;
          const y =
            body.position.y +
            0.88 -
            0.39 * Math.cos(a) +
            0.013 * Math.sin(a) -
            0.405 * Math.cos(b);
          assert.ok(y > 0.085, String(y));
        }
      }
    }
});
