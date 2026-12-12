import assert from "node:assert/strict";
import test from "node:test";
import { driveToward, route } from "./run.mjs";
import { Game } from "../src/game.ts";
import { fresh } from "../src/save.ts";
import { ray, pt, places } from "../src/map.ts";
import { landmarks, navigate, clock } from "../src/district.ts";
import { markers } from "../src/guidance.ts";

test("all 30 landmark pairs route around buildings", () => {
  for (const a of landmarks)
    for (const b of landmarks) {
      if (a === b) continue;
      let p = a;
      for (const q of navigate(a, b)) {
        assert.equal(ray(p, q, "port"), 1, JSON.stringify({ a, b, p, q }));
        p = q;
      }
      assert.equal(p, b);
    }
});
test("seven-stop night run can be driven, restarted and abandoned without touching story saves", () => {
  const g = new Game();
  let writes = 0;
  g.store = () => writes++;
  g.startDrive(true);
  for (const [x, z] of [
    [-60, 188],
    [52, 188],
    [52, 153],
    [52, -122],
    [26, -122],
    [0, -122],
    [0, 1],
    [0, 100],
    [-30, 100],
    [-60, 100],
    [-60, 60],
  ]) {
    driveToward(g, x, z);
  }
  assert.ok(!g.cruise.running && g.cruise.best > 0, JSON.stringify(g.cruise));
  const best = g.cruise.best;
  g.startDrive(true);
  assert.equal(g.cruise.best, best);
  g.restore();
  assert.equal(g.cruise.leg, 0);
  g.cruise.setRoute(2);
  assert.equal(markers(g).goal, landmarks[2]);
  g.car.health = 38;
  g.interact();
  assert.equal(g.car.health, 100);
  assert.equal(writes, 0);
  g.start({ ...fresh(true), check: "ENTRY" });
  assert.equal(g.cruise, null);
  assert.equal(g.zone, "laundry");
  assert.equal(g.save.paid, true);
  assert.equal(clock(64.35), "1:04.3");
});
test("optional South Quay escape can reach the handoff and finish the whole mission", () => {
  const g = route(new Game(), false, false, true);
  assert.equal(g.gate, 9);
  assert.equal(g.stage, "COMPLETE");
  assert.equal(g.earned, 1000000);
});
test("route switching preserves shared progress and cannot advance a checkpoint or bypass pursuit", () => {
  const g = new Game();
  g.start({ ...fresh(), check: "ESCAPE" });
  g.interact();
  g.toggleRoute();
  g.gate = 6;
  g.car.health = 25;
  g.p = pt(-60, 60);
  g.updateMission(0.016);
  assert.equal(g.car.health, 100);
  assert.equal(g.gate, 7);
  g.toggleRoute();
  assert.equal(g.gate, 4);
  g.p = pt(0, 20);
  g.updateMission(0.016);
  g.toggleRoute();
  assert.equal(g.gateCount, 5);
  g.seat = -1;
  g.exchange = 0;
  g.p = places.club;
  g.memory = 2;
  assert.notEqual(g.prompt, "Enter Meridian");
  g.memory = 0;
  assert.equal(g.prompt, "Enter Meridian");
});
test("after exiting near the club the objective remains Clean Data and stale calls end on entry", () => {
  const g = new Game();
  g.start();
  g.p = pt(-3, 3);
  g.interact();
  g.exchange = 0;
  g.p.z = g.car.z = 5;
  g.interact();
  g.stageTo("APPROACH");
  assert.equal(g.goal, places.laundry);
  g.enterLaundry();
  assert.ok(g.lines.every((l) => l.trigger === "laundry"));
});

test("map guides drivers out of the construction pocket instead of across the barrier", () => {
  for (const p of [pt(59, -52), pt(59, -49)]) {
    let prev = p;
    for (const step of navigate(p, landmarks[2])) {
      assert.equal(ray(prev, step, "port"), 1);
      prev = step;
    }
    assert.equal(prev, landmarks[2]);
  }
});
