import R from "@dimforge/rapier3d-compat";
import assert from "node:assert/strict";
import { test } from "node:test";
import { Game } from "../src/game.ts";
import { drive, fits, occupied, vehicle } from "../src/physics.ts";
import { fresh } from "../src/save.ts";
import { clear, pt } from "../src/map.ts";
import { streets } from "../src/district.ts";

await R.init();
const dt = 1 / 60;
function advance(g, n, ...keys) {
  g.keys = new Set(keys);
  for (let i = 0; i < n; i++) g.tick(dt);
}

test("service brake overrides held throttle and reverse at a complete stop", () => {
  for (const direction of [-1, 1]) {
    const c = vehicle(0, 0);
    c.speed = direction * 7;
    for (let i = 0; i < 60; i++) drive(c, dt, direction, 0, true);
    assert.equal(c.speed, 0);
    const z = c.z;
    for (let i = 0; i < 60; i++) drive(c, dt, direction, 0, true);
    assert.equal(c.z, z);
  }
});

test("parked vehicle blocks oncoming traffic even diagonally, reverse clears contact", () => {
  for (const yaw of [0, 0.69, Math.PI / 2]) {
    const c = vehicle(0, 0),
      spare = vehicle(0, -13, yaw);
    for (let i = 0; i < 150; i++) {
      drive(c, dt, 1, 0, false, [c, spare]);
      assert.ok(fits(c, c.yaw, [c, spare]));
    }
    assert.ok(c.z > spare.z && c.health < 100);
    assert.equal(spare.z, -13);
    const z = c.z;
    for (let i = 0; i < 60; i++) drive(c, dt, -1, 0, false, [c, spare]);
    assert.ok(c.z > z + 3);
  }
});

test("a glancing wall contact slides along the curb and steering can recover", () => {
  const c = vehicle(45.5, -55, -0.12);
  for (let i = 0; i < 180; i++) {
    drive(c, dt, 1, i > 85 && i < 96 ? 1 : 0, false);
    assert.ok(fits(c, c.yaw));
  }
  assert.ok(c.x > 46 && c.z < -75);
});

test("entry and exit reject repeated interact and hold the vehicle still", () => {
  const g = new Game();
  g.start();
  g.p = pt(-1, 0);
  g.interact();
  assert.equal(g.seat, 0);
  assert.equal(g.side, 1);
  g.interact();
  assert.equal(g.prompt, "");
  advance(g, 39, "KeyW", "KeyA");
  assert.equal(g.car.speed, 0);
  assert.equal(g.car.yaw, 0);
  advance(g, 1);
  g.interact();
  g.interact();
  assert.equal(g.seat, -1);
  const p = { ...g.p };
  advance(g, 16, "KeyD");
  assert.deepEqual(g.p, p);
  advance(g, 25);
  assert.equal(g.prompt, "Enter car");
});

test("closest usable car wins and exit avoids parked bodies and walls", () => {
  const g = new Game();
  g.start();
  g.cars = [vehicle(0.31, 2.9), vehicle(-2.7, 2.9)];
  g.p = pt(-1.23, 2.9);
  g.interact();
  assert.equal(g.seat, 1);
  advance(g, 41);
  g.interact();
  assert.equal(g.side, -1);
  assert.ok(!g.cars.some((c) => occupied(g.p, c)));
  g.start();
  g.cars[0] = vehicle(6, -41);
  g.p = pt(4, -41);
  g.interact();
  advance(g, 41);
  g.interact();
  assert.equal(g.side, -1);
  assert.ok(clear(g.p, "port", 0.36));
});

test("disabled vehicle surfaces spare, keeps mission progress, and retry restores cars", () => {
  const g = new Game();
  g.start({ ...fresh(), check: "ESCAPE" });
  g.interact();
  g.car.health = 0;
  advance(g, 1);
  assert.match(g.job, /disabled/);
  g.interact();
  assert.equal(g.goal, g.cars[1]);
  assert.match(g.job, /other car/);
  assert.equal(g.prompt, "");
  g.p = pt(-2, -90);
  g.interact();
  assert.equal(g.seat, 1);
  g.car.health = 0;
  advance(g, 1);
  assert.ok(g.failed);
  g.restore();
  assert.equal(g.failed, "");
  assert.equal(g.cars[0].health, 100);
  assert.equal(g.seat, -1);
});

test("escape gates accept the inside lane even at the waterfront corner", () => {
  const g = new Game();
  g.start({ ...fresh(), check: "ESCAPE" });
  g.gate = 1;
  g.p = pt(45.5, -112.5);
  g.updateMission(dt);
  assert.equal(g.gate, 2);
  for (const x of [45.5, 58.9]) {
    g.gate = 2;
    g.p = pt(x, -63.6);
    g.updateMission(dt);
    assert.equal(g.gate, 3);
  }
});

test("steering away from a flush wall pivots the overhang clear in either gear", () => {
  for (const direction of [1, -1]) {
    const c = vehicle(45.021, -55);
    c.speed = direction * 7;
    for (let i = 0; i < 36; i++) {
      const yaw = c.yaw;
      drive(c, dt, direction, 1, false);
      assert.equal(c.previousYaw, yaw);
      assert.ok(fits(c, c.yaw));
    }
    assert.ok(c.x > 46, `wall locked the steering while speed was ${c.speed}`);
    assert.ok(c.yaw * direction > 0.4);
  }
});

test("steering out from beside a parked car never moves the parked vehicle", () => {
  const spare = vehicle(0, -37);
  const c = vehicle(2.041, -37);
  for (let i = 0; i < 35; i++) {
    drive(c, dt, 1, 1, false, [spare, c]);
    assert.ok(fits(c, c.yaw, [spare, c]));
  }
  assert.deepEqual(spare, vehicle(0, -37));
  assert.ok(c.x > 2.72);
});

test("brushing a wall nearly parallel does not act like a full brake", () => {
  const c = vehicle(45.058, -55, -0.015);
  c.speed = 18;
  for (let i = 0; i < 60; i++) {
    drive(c, dt, 1, 0, false);
    assert.ok(fits(c, c.yaw));
  }
  assert.equal(c.health, 100);
  assert.ok(c.speed > 17);
  assert.ok(c.z < -72);
});

test("a brief steering tap makes a smaller correction than sustained steering", () => {
  const c = vehicle(0, -35);
  c.speed = 15;
  drive(c, dt, 1, 1, false);
  const tap = c.yaw;
  for (let i = 0; i < 10; i++) drive(c, dt, 1, 1, false);
  assert.ok(tap > 0 && tap * 2 < c.yaw / 11);
  const heading = c.yaw;
  drive(c, dt, 1, 0, false);
  assert.equal(c.yaw, heading);
});

test("steering correction cannot push the coupe into adjacent traffic", () => {
  const c = vehicle(45.021, -55);
  const spare = vehicle(47.062, -55);
  c.speed = 4;
  for (let i = 0; i < 25; i++) {
    drive(c, dt, 1, 1, false, [c, spare]);
    assert.ok(fits(c, c.yaw, [c, spare]));
  }
  assert.ok(c.z < -57);
  assert.ok(Math.abs(c.x - 45.021) < 0.002);
});

test("the coupe can traverse each mapped street without clipping static obstacles", () => {
  for (const [x, z, endX, endZ] of streets) {
    const c = vehicle(x, z, Math.atan2(endX - x, z - endZ));
    const arrived = () => Math.hypot(c.x - endX, c.z - endZ) <= 0.5;
    for (let i = 0; i < 1200 && !arrived(); i++) {
      drive(c, dt, 1, 0, false);
      assert.equal(c.impact, 0);
      assert.ok(fits(c, c.yaw));
    }
    assert.ok(arrived(), `blocked on road from ${x},${z} to ${endX},${endZ}`);
  }
});
